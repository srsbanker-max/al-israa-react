"""Upload dist + API to cPanel public_html. Credentials via environment only.
Use the main cPanel FTP account (not a jailed extra FTP user).
Required env: FTP_HOST FTP_USER FTP_PASS DB_USER DB_PASS DB_NAME
Optional: FTP_REMOTE=public_html SITE_URL DB_HOST
"""
from __future__ import annotations

import ftplib
import io
import os
import ssl
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
API = ROOT / "API"
SKIP_API = {"install.php", "config.php", "migrate_approve_existing.php"}


def env(name: str) -> str:
    v = os.environ.get(name, "")
    if not v:
        raise SystemExit(f"missing env {name}")
    return v


def php_str(value: str) -> str:
    return "'" + value.replace("\\", "\\\\").replace("'", "\\'") + "'"


def production_config() -> bytes:
    return (
        "<?php\n"
        "return array(\n"
        f"    'db_host' => {php_str(os.environ.get('DB_HOST', 'localhost'))},\n"
        f"    'db_user' => {php_str(env('DB_USER'))},\n"
        f"    'db_pass' => {php_str(env('DB_PASS'))},\n"
        f"    'db_name' => {php_str(env('DB_NAME'))},\n"
        "    'db_port' => 3306,\n"
        ");\n"
    ).encode("utf-8")


def ftp_connect() -> ftplib.FTP:
    ftp = ftplib.FTP()
    ftp.connect(env("FTP_HOST"), 21, timeout=45)
    ftp.login(env("FTP_USER"), env("FTP_PASS"))
    ftp.set_pasv(True)
    return ftp


def chdir(ftp: ftplib.FTP, remote_dir: str) -> None:
    ftp.cwd("/")
    for part in [p for p in remote_dir.replace("\\", "/").split("/") if p]:
        try:
            ftp.cwd(part)
        except ftplib.error_perm:
            ftp.mkd(part)
            ftp.cwd(part)


def mkdir(ftp: ftplib.FTP, name: str) -> None:
    try:
        ftp.mkd(name)
    except ftplib.error_perm:
        pass


def store(ftp: ftplib.FTP, local: Path) -> bool:
    name = local.name
    try:
        with local.open("rb") as fh:
            ftp.storbinary("STOR " + name, fh)
        return True
    except ftplib.error_perm:
        try:
            ftp.voidcmd("SITE CHMOD 644 " + name)
        except ftplib.error_perm:
            pass
        try:
            ftp.delete(name)
        except ftplib.error_perm:
            pass
        try:
            with local.open("rb") as fh:
                ftp.storbinary("STOR " + name, fh)
            return True
        except ftplib.error_perm as e:
            pwd = ftp.pwd().replace("\\", "/").rstrip("/")
            stub = name == ".htaccess" or (name == "index.html" and pwd.endswith("/uploads"))
            if stub:
                print("   skip", name, e)
                return False
            raise


def upload_dir(ftp: ftplib.FTP, local_dir: Path, skip: set[str]) -> int:
    n = 0
    for item in sorted(local_dir.iterdir(), key=lambda p: (not p.is_dir(), p.name.lower())):
        if item.name in skip:
            continue
        if item.name.startswith(".") and item.name not in {".htaccess"}:
            continue
        if item.is_dir():
            mkdir(ftp, item.name)
            ftp.cwd(item.name)
            n += upload_dir(ftp, item, skip)
            ftp.cwd("..")
            continue
        print("  ", item.name)
        if store(ftp, item):
            n += 1
    return n


def http_get(url: str) -> tuple[int, str]:
    ctx = ssl.create_default_context()
    req = urllib.request.Request(url, headers={"User-Agent": "israa-deploy/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60, context=ctx) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", "replace") if e.fp else ""
        return e.code, body


def main() -> None:
    if not DIST.is_dir():
        raise SystemExit("dist/ missing — run npm run build first")
    remote_root = os.environ.get("FTP_REMOTE", "public_html")
    site = os.environ.get("SITE_URL", "https://maqratalesraa.com").rstrip("/")

    ftp = ftp_connect()
    print("PWD", ftp.pwd())
    login_names = set()
    try:
        login_names = set(ftp.nlst())
    except ftplib.error_perm:
        pass
    # Extra FTP users are jailed into a folder that already looks like a site.
    if "public_html" in login_names and "assets" not in login_names:
        remote_root = "public_html"
        print("detected main cPanel account — upload to public_html")
    elif "assets" in login_names and "index.html" in login_names:
        remote_root = ""
        print("detected extra-FTP jail at login — uploading here")
    if remote_root and remote_root not in {".", "/", ""}:
        chdir(ftp, remote_root)
    print("ROOT", ftp.pwd())

    print("Uploading frontend...")
    n_front = upload_dir(ftp, DIST, set())
    print("frontend files", n_front)

    mkdir(ftp, "uploads")
    ftp.cwd("uploads")
    for sub in ("media", "library", "content", "images", "honors", "blog"):
        mkdir(ftp, sub)
        try:
            ftp.voidcmd("SITE CHMOD 777 " + sub)
        except ftplib.error_perm:
            pass
    try:
        ftp.voidcmd("SITE CHMOD 777 .")
    except ftplib.error_perm:
        pass
    ftp.cwd("..")

    print("Uploading API...")
    mkdir(ftp, "API")
    ftp.cwd("API")
    n_api = upload_dir(ftp, API, SKIP_API)
    ftp.storbinary("STOR config.php", io.BytesIO(production_config()))
    print("api files", n_api + 1)
    try:
        ftp.delete("install.php")
    except ftplib.error_perm:
        pass
    ftp.quit()

    time.sleep(2)
    print("Checking site...")
    for url in [site + "/", site + "/API/test.php", site + "/API/registrations.php"]:
        status, body = http_get(url)
        print(status, url, body[:220].replace("\n", " "))


if __name__ == "__main__":
    main()
