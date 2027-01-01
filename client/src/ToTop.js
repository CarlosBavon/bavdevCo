import { useEffect, useState } from 'react';
import './styles.css';

export default function ToTop() {
    const [scroll, setScroll] = useState({ show: false, progress: 0 });

    useEffect(() => {
        function update() {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            setScroll({ show: window.scrollY > 400, progress: max > 0 ? Math.min(window.scrollY / max, 1) : 0 });
        }
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, []);

    return (
        <button
            className={scroll.show ? 'totop show' : 'totop'}
            onClick={() => window.scrollTo({ top: 0 })}
            aria-label="Back to top"
        >
            <svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true">
                <circle cx="28" cy="28" r="25" className="track" />
                <circle cx="28" cy="28" r="25" className="fill" pathLength="1"
                    strokeDasharray="1" strokeDashoffset={1 - scroll.progress} transform="rotate(-90 28 28)" />
                <path className="arrow" d="M28 37V20M21 27l7-7 7 7" />
            </svg>
        </button>
    );
}