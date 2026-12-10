import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import VideoProjectGallery from "../components/VideoProjectGallery";
import VideoProjectPlayer from "../components/VideoProjectPlayer";
import VideoProjectWheel from "../components/VideoProjectWheel";
import { videoProjects } from "../data/videoMotionPortfolio";
import { videoToolGroups } from "../data/videoStudioTools";
import "./CreativeServiceDetail.css";

const WHATSAPP_LINK =
  "https://wa.me/94763307535?text=Hi%20NuraNova%2C%20I%27d%20like%20to%20discuss%20a%20video%20or%20motion%20graphics%20project.";

function StudioToolkit() {
  return (
    <section className="vm-tools vm-section" aria-labelledby="vm-tools-title">
      <h2 id="vm-tools-title">Tools we use</h2>
      <div className="vm-tool-groups">
        {videoToolGroups.map((group) => (
          <div className="vm-tool-group" key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.tools.map((tool) => (
                <li key={tool.name}>
                  {tool.icon ? (
                    <img className="vm-tool-mark" src={tool.icon} alt="" width={36} height={36} loading="lazy" decoding="async" />
                  ) : (
                    <span className="vm-tool-mark vm-tool-mark--ai" aria-hidden="true">{tool.badge}</span>
                  )}
                  <span className="vm-tool-info"><strong>{tool.name}</strong><small>{tool.use}</small></span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function CreativeServiceDetail() {
  const [player, setPlayer] = useState(null);
  const playerTrigger = useRef(null);

  const openProject = (project, queue, trigger) => {
    playerTrigger.current = trigger;
    setPlayer({ project, queue });
  };

  const closeProject = () => {
    setPlayer(null);
    playerTrigger.current?.focus({ preventScroll: true });
    playerTrigger.current = null;
  };

  const navigatePlayer = (direction) => {
    setPlayer((current) => {
      if (!current) return current;
      const index = current.queue.indexOf(current.project);
      const next = (index + direction + current.queue.length) % current.queue.length;
      return { ...current, project: current.queue[next] };
    });
  };

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    const previousMeta = document.querySelector('meta[name="description"]');
    const description = previousMeta ?? document.createElement("meta");
    const previousDescription = description.content;

    document.title = "Video Editing & Motion Graphics Sri Lanka | NuraNova";
    description.name = "description";
    description.content = "Video editing, motion graphics and social content by NuraNova Solutions. Browse our film, motion and social portfolio.";
    if (!previousMeta) document.head.append(description);

    return () => {
      document.title = previousTitle;
      if (previousMeta) description.content = previousDescription;
      else description.remove();
    };
  }, []);

  return (
    <main className="vm-page">
      <section className="vm-hero" aria-labelledby="vm-page-title">
        <div className="vm-hero-inner">
          <div className="vm-hero-copy">
            <Link className="vm-back" to="/#service-page"><span aria-hidden="true">&larr;</span> All services</Link>
            <h1 id="vm-page-title">Video Editing <span>&amp; Motion Graphics</span></h1>
            <p>We edit footage, animate graphics and make social cuts for brands and creators.</p>
            <div className="vm-hero-actions">
              <a className="vm-button vm-button-primary" href="#selected-work">View projects <span aria-hidden="true">&darr;</span></a>
              <a className="vm-button" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">Start a project <span aria-hidden="true">&#8599;</span></a>
            </div>
          </div>
          <VideoProjectWheel projects={videoProjects} onOpen={openProject} />
        </div>
      </section>

      <VideoProjectGallery onOpen={openProject} />
      <StudioToolkit />

      <section className="vm-contact vm-section" id="video-motion-contact" aria-labelledby="video-motion-contact-title">
        <h2 id="video-motion-contact-title">Have a video in mind?</h2>
        <a className="vm-button vm-button-primary" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">
          Message us on WhatsApp <span aria-hidden="true">&#8599;</span>
        </a>
      </section>

      {player && (
        <VideoProjectPlayer project={player.project} queue={player.queue} onClose={closeProject} onNavigate={navigatePlayer} />
      )}
    </main>
  );
}
