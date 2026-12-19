import { useEffect, useState } from "react";

export default function PosterLoader({ wallRef, onLoaded }) {
  const [progress, setProgress] = useState(0);
  const [retry, setRetry] = useState(null);

  useEffect(() => {
    const images = [...wallRef.current.querySelectorAll(".poster-frame img")];
    let cancelled = false;
    let decoded = 0;

    async function load(pending) {
      const failed = [];
      await Promise.all(
        pending.map(async (image) => {
          try {
            await image.decode();
          } catch {
            failed.push(image);
            return;
          }
          if (!cancelled) setProgress(Math.floor((++decoded / images.length) * 100));
        })
      );
      if (cancelled) return;
      if (!failed.length) {
        onLoaded(true);
        return;
      }
      setRetry(() => () => {
        setRetry(null);
        for (const image of failed) {
          const url = new URL(image.src);
          url.searchParams.set("retry", Date.now());
          image.src = url.href;
        }
        load(failed);
      });
    }

    load(images);
    return () => {
      cancelled = true;
    };
  }, [wallRef, onLoaded]);

  return (
    <div className="poster-loader">
      <div role="progressbar" aria-label="Loading posters" aria-valuenow={progress}>
        {progress}%
      </div>
      {retry && (
        <div className="poster-load-error" role="alert">
          Some posters couldn’t load.
          <button type="button" className="poster-download" onClick={retry}>
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
