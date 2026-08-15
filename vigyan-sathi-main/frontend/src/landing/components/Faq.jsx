import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  { q: 'What is VigyanSathi?', a: 'An offline-first interactive hub of 3D lab simulations, AI quizzes, and 3D quiz games built for Nepal Class 11 and 12 CDC syllabus.' },
  { q: 'Do I need internet to use it?', a: 'No. After one online visit, every lab and game is cached in your browser. QR quizzes work fully offline.' },
  { q: 'How do students log in?', a: 'Use the Student ID and password issued by your teacher. First-time users set their own password.' },
  { q: 'Can I play a quiz as a game?', a: 'Yes. Any AI-generated or QR-scanned quiz can be launched as Rabbit Hop, Meteor Fire, or Save the Man.' },
  { q: 'Is it aligned with the Nepal curriculum?', a: 'Yes — simulations and questions follow the National Curriculum Development Center (CDC) Class 11 & 12 syllabus.' },
];

const Faq = () => {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" style={{ padding: '48px 20px', maxWidth: '800px', margin: '0 auto', scrollMarginTop: '80px' }}>
      <div style={{ textAlign: 'center', marginBottom: '26px' }}>
        <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.1rem)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
          Frequently Asked Questions
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {FAQS.map((f, i) => (
          <div key={f.q} className="glass-card" style={{ padding: '18px 20px' }}>
            <button onClick={() => setOpen(open === i ? -1 : i)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>
              <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', textAlign: 'left' }}>{f.q}</span>
              <ChevronDown size={17} color="var(--accent-blue)" style={{ transform: open === i ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s ease', flexShrink: 0 }} />
            </button>
            {open === i && (
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: '10px 0 0 0', lineHeight: 1.6 }}>{f.a}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default Faq;