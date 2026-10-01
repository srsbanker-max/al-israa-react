<?php
/* ============================================================
   Passwords never leave the server: API responses carry a
   has_password flag instead, and a blank password on save keeps
   the stored one. Login checks go through login.php.
   ============================================================ */

if (!function_exists('israa_scrub_row')) {
    function israa_scrub_row($row) {
        if (!is_array($row)) return $row;
        if (array_key_exists('password', $row)) {
            $row['has_password'] = trim((string)$row['password']) !== '';
            unset($row['password']);
        }
        return $row;
    }

    function israa_scrub_payload($data) {
        if (!is_array($data) || !count($data)) return $data;
        if (array_keys($data) === range(0, count($data) - 1)) {
            return array_map('israa_scrub_row', $data);
        }
        return israa_scrub_row($data);
    }

    function israa_drop_blank_password(array $input) {
        unset($input['has_password'], $input['hasPassword']);
        if (array_key_exists('password', $input) && trim((string)$input['password']) === '') {
            unset($input['password']);
        }
        return $input;
    }

    function israa_decode_settings($data) {
        if (is_array($data)) return $data;
        $d = json_decode((string)$data, true);
        return is_array($d) ? $d : array();
    }

    function israa_scrub_settings_row($row) {
        if (!is_array($row) || !array_key_exists('data', $row)) return $row;
        $d = israa_decode_settings($row['data']);
        $d['adminPasswordSet'] = isset($d['adminPassword']) && trim((string)$d['adminPassword']) !== '';
        unset($d['adminPassword'], $d['adminPasswordNew']);
        $row['data'] = json_encode($d, JSON_UNESCAPED_UNICODE);
        return $row;
    }

    function israa_scrub_settings_payload($data) {
        if (!is_array($data) || !count($data)) return $data;
        if (array_keys($data) === range(0, count($data) - 1)) {
            return array_map('israa_scrub_settings_row', $data);
        }
        return israa_scrub_settings_row($data);
    }

    function israa_settings_data($conn, $id) {
        $stmt = $conn->prepare('SELECT `data` FROM `app_settings` WHERE `id` = ? LIMIT 1');
        if (!$stmt) return array();
        $sid = (string)$id;
        $stmt->bind_param('s', $sid);
        $stmt->execute();
        $res = $stmt->get_result();
        $row = $res ? $res->fetch_assoc() : null;
        $stmt->close();
        return $row ? israa_decode_settings($row['data']) : array();
    }

    /* The admin password changes only via an explicit adminPasswordNew; anything else keeps the stored one. */
    function israa_merge_settings_secrets($conn, $id, $incoming) {
        $d = israa_decode_settings($incoming);
        $new = isset($d['adminPasswordNew']) ? trim((string)$d['adminPasswordNew']) : '';
        unset($d['adminPassword'], $d['adminPasswordNew'], $d['adminPasswordSet']);
        $existing = israa_settings_data($conn, $id);
        if ($new !== '') {
            $d['adminPassword'] = $new;
        } elseif (isset($existing['adminPassword']) && trim((string)$existing['adminPassword']) !== '') {
            $d['adminPassword'] = $existing['adminPassword'];
        }
        return $d;
    }
}
