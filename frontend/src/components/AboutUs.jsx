import React from 'react';
import { Bot } from 'lucide-react';
import { motion } from 'framer-motion';

const AboutUs = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass"
      style={{ padding: '3rem', maxWidth: '800px', margin: '0 auto' }}
    >
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div style={{ display: 'inline-flex', padding: '1rem', background: 'rgba(139, 92, 246, 0.1)', borderRadius: '50%', marginBottom: '1.5rem', boxShadow: '0 0 30px rgba(139, 92, 246, 0.2)' }}>
          <Bot size={48} color="var(--primary)" />
        </div>
        <h2 className="font-heading text-gradient" style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>About This Assistant</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', lineHeight: '1.6' }}>
          This WhatsApp assistant is built to support GATIOD-based injury assessment under WICA using a structured local markdown wiki.
        </p>
      </div>

      <div style={{ display: 'grid', gap: '2rem', marginBottom: '3rem' }}>
        <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
          <h3 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--primary-hover)' }}>Purpose</h3>
          <p style={{ color: 'var(--text-main)', lineHeight: '1.7', opacity: 0.9 }}>
            The goal is to keep the bot focused on injury and occupational-disease assessment. It should identify whether a case is inside GATIOD scope, ask for the missing facts needed for PI%, and avoid pretending to be a general assistant.
          </p>
        </div>

        <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
          <h3 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--success)' }}>What It Handles</h3>
          <ul style={{ color: 'var(--text-main)', lineHeight: '1.7', opacity: 0.9, paddingLeft: '1.5rem' }}>
            <li>The 9 GATIOD body systems</li>
            <li>Permanent incapacity vs current incapacity questions</li>
            <li>Combined Values logic for total PI%</li>
            <li>Scope redirection for non-injury queries</li>
          </ul>
        </div>

        <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '2rem', borderRadius: '16px', border: '1px solid var(--border)' }}>
          <h3 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '1rem', color: 'var(--warning)' }}>How It Works</h3>
          <p style={{ color: 'var(--text-main)', lineHeight: '1.7', opacity: 0.9 }}>
            The backend classifies the user’s question into a GATIOD intent, loads the relevant wiki pages, and responds using the guide’s rules for measurements, duplication control, and PI combination. If the LLM is unavailable, fallback rules still keep replies inside the injury-assessment domain.
          </p>
        </div>
      </div>
    </motion.div>
  );
};

export default AboutUs;
