import { useEffect, useState } from "react";
import Store from "../lib/store.js";
import Navbar from "../components/Navbar.jsx";
import Hero from "../components/Hero.jsx";
import About from "../components/About.jsx";
import AcademyStats from "../components/AcademyStats.jsx";
import VisionMission from "../components/VisionMission.jsx";
import License from "../components/License.jsx";
import Offerings from "../components/Offerings.jsx";
import Advantages from "../components/Advantages.jsx";
import Online from "../components/Online.jsx";
import Teachers from "../components/Teachers.jsx";
import Projects from "../components/Projects.jsx";
import Management from "../components/Management.jsx";
import Schedule from "../components/Schedule.jsx";
import CirclesStrip from "../components/CirclesStrip.jsx";
import MediaCenter from "../components/MediaCenter.jsx";
import Blog from "../components/Blog.jsx";
import SummerCourses from "../components/SummerCourses.jsx";
import HonorBoard from "../components/HonorBoard.jsx";
import Library from "../components/Library.jsx";
import QuranMushaf from "../components/QuranMushaf.jsx";
import QiraatMushaf from "../components/QiraatMushaf.jsx";
import UthmaniMushaf from "../components/UthmaniMushaf.jsx";
import QiraatTarajim from "../components/QiraatTarajim.jsx";
import Muhaffiz from "../components/Muhaffiz.jsx";
import HuffazGuide from "../components/HuffazGuide.jsx";
import ContentLibrarySection from "../components/ContentLibrarySection.jsx";
import Regulations from "../components/Regulations.jsx";
import Policies from "../components/Policies.jsx";
import PrivacyPolicy from "../components/PrivacyPolicy.jsx";
import Faq from "../components/Faq.jsx";
import IslamicLinks from "../components/IslamicLinks.jsx";
import Register from "../components/Register.jsx";
import Testimonials from "../components/Testimonials.jsx";
import Contact from "../components/Contact.jsx";
import Footer from "../components/Footer.jsx";
import ChatWidget from "../components/ChatWidget.jsx";

export default function Home() {
  const [settings, setSettings] = useState(() => Store.getSettings());

  useEffect(() => {
    const refresh = () => setSettings(Store.getSettings());
    window.addEventListener("israa-home-update", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("israa-home-update", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    document.title = settings.academyName + " | Al-Israa Global Quran Academy";
  }, [settings]);

  useEffect(() => {
    function jump() {
      const raw = String(window.location.hash || "").replace(/^#/, "");
      if (!raw) return;
      const id = raw.split("/")[0];
      const el = (id === "reviews" && document.getElementById("review-form")) || document.getElementById(id);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    const t = window.setTimeout(jump, 80);
    window.addEventListener("hashchange", jump);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("hashchange", jump);
    };
  }, []);

  return (
    <>
      <Navbar settings={settings} />
      <main>
        <Hero />
        <About />
        <AcademyStats />
        <VisionMission />
        <Offerings />
        <Advantages />
        <License settings={settings} />
        <SummerCourses />
        <Online settings={settings} />
        <Teachers />
        <Projects />
        <Management />
        <CirclesStrip />
        <Schedule />
        <HonorBoard />
        <MediaCenter />
        <Blog />
        <Library />
        <QuranMushaf />
        <QiraatMushaf />
        <UthmaniMushaf />
        <QiraatTarajim />
        <Muhaffiz />
        <HuffazGuide />
        <ContentLibrarySection sectionKey="reflections" />
        <ContentLibrarySection sectionKey="memorizers" />
        <ContentLibrarySection sectionKey="isnad" />
        <Regulations />
        <Policies />
        <PrivacyPolicy settings={settings} />
        <Faq />
        <Register settings={settings} />
        <Testimonials />
        <IslamicLinks />
        <Contact settings={settings} />
      </main>
      <Footer settings={settings} />
      <ChatWidget settings={settings} />
    </>
  );
}
