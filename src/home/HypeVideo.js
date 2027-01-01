import React, { useRef, useState } from "react";
import video from "../res/video/hype_2026.mp4";
import poster from "../res/images/hype_poster.webp";

/** The 2026 promo. It has loud music, so it only plays, or downloads, when asked. */
const HypeVideo = () => {
  const player = useRef(null);
  const [started, setStarted] = useState(false);
  const play = () => { player.current.play(); player.current.focus(); };
  // The last frame is blank, so go back to the cover picture.
  const finish = () => { setStarted(false); player.current.load(); };

  return (
    <div className="hype">
      <video
        ref={player} src={video} poster={poster} width="1280" height="720" preload="none" playsInline tabIndex={-1}
        controls={started} onPlay={() => setStarted(true)} onEnded={finish}
        aria-label="The Nexus 2026 promo: four sports, four months, four teams. It's a community chasing something greater. All for Jesus."
      />
      {!started && (
        <button className="hype-play" onClick={play} aria-label="Play the 2026 hype video, 17 seconds, with sound">
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" /></svg>
        </button>
      )}
    </div>
  );
};

export default HypeVideo;
