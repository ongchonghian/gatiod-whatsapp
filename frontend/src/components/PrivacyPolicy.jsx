import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

const PrivacyPolicy = () => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass" 
      style={{ padding: '3rem', maxWidth: '800px', margin: '0 auto' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
        <ShieldAlert size={36} color="var(--primary)" />
        <h2 className="font-heading text-gradient" style={{ fontSize: '2rem', margin: 0 }}>Privacy & Data Policy</h2>
      </div>

      <div style={{ display: 'grid', gap: '2rem', color: 'var(--text-main)', lineHeight: '1.6' }}>
        <section>
          <h3 style={{ color: 'var(--primary-hover)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>1. Data Logging</h3>
          <p style={{ opacity: 0.9 }}>
            The assistant logs incoming and outgoing WhatsApp messages to support injury-assessment traceability, debugging, and quality review of PI-related replies. Logs are stored in the local SQLite database and wiki log files controlled by the operator.
          </p>
        </section>

        <section>
          <h3 style={{ color: 'var(--primary-hover)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>2. LLM Cloud Processing</h3>
          <p style={{ opacity: 0.9 }}>
            Incoming queries may be transmitted to Google’s Generative AI API for intent classification and response generation. Because injury cases can contain sensitive details, avoid sending unnecessary personal identifiers through the bot.
          </p>
        </section>

        <section>
          <h3 style={{ color: 'var(--primary-hover)', marginBottom: '0.75rem', fontSize: '1.1rem' }}>3. Local Deployment</h3>
          <p style={{ opacity: 0.9 }}>
            This application is intended to be run locally by the operator. You control the database, the wiki files, and the generated logs on your own machine. This repo does not introduce its own remote analytics layer.
          </p>
        </section>
        
        <section style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.2)', padding: '1.5rem', borderRadius: '12px', marginTop: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--warning)', fontSize: '0.95rem' }}>
            <strong>DISCLAIMER:</strong> Ensure compliance with WhatsApp Terms of Service when running automated bots on personal or business accounts.
          </p>
        </section>
      </div>
    </motion.div>
  );
};

export default PrivacyPolicy;
