import { useEffect, useState } from "react";
import { AppProvider } from "../context/AppContext.jsx";
import Store from "../lib/store.js";
import Intro from "../components/Intro.jsx";
import Navbar from "../components/Navbar.jsx";
import Hero from "../components/Hero.jsx";
import About from "../components/About.jsx";
import VisionMission from "../components/VisionMission.jsx";
import License from "../components/License.jsx";
import Offerings from "../components/Offerings.jsx";
import Advantages from "../components/Advantages.jsx";
import Online from "../components/Online.jsx";
import Teachers from "../components/Teachers.jsx";
import Projects from "../components/Projects.jsx";
import Management from "../components/Management.jsx";
import Schedule from "../components/Schedule.jsx";
import MediaCenter from "../components/MediaCenter.jsx";
import Blog from "../components/Blog.jsx";
import SummerCourses from "../components/SummerCourses.jsx";
import HonorBoard from "../components/HonorBoard.jsx";
import Library from "../components/Library.jsx";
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

  return (
    <AppProvider>
      <Intro />
      <Navbar settings={settings} />
      <main>
        <Hero />
        <About />
        <VisionMission />
        <Offerings />
        <Advantages />
        <License settings={settings} />
        <SummerCourses />
        <Online settings={settings} />
        <Teachers />
        <Projects />
        <Management />
        <Schedule />
        <HonorBoard />
        <MediaCenter />
        <Blog />
        <Library />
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
    </AppProvider>
  );
}
