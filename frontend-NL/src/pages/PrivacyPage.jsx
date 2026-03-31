import React from 'react';
import { Link } from 'react-router-dom';
import NigerianLogo from '../components/Logo/NigerianLogo';

const PrivacyPage = () => {
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="legal-page-container">
      <div className="legal-glass-card">
        <div className="legal-header">
          <Link to="/" className="legal-home-link">
            <NigerianLogo width="40" height="40" />
            <span>Zero Mumu Tax</span>
          </Link>
          <div className="legal-badge">NTA 2025</div>
        </div>

        <h1 className="legal-title">Privacy Policy</h1>
        <p className="legal-last-updated">Last Updated: March 5, 2026</p>

        <div className="legal-notice-banner">
          <span className="notice-icon">🔒</span>
          <span>We never sell your data. Your privacy is our priority.</span>
        </div>

        <div className="privacy-highlights">
          <div className="highlight-item">
            <span className="highlight-icon">📱</span>
            <span>Local calculations</span>
          </div>
          <div className="highlight-item">
            <span className="highlight-icon">🔐</span>
            <span>Encrypted in transit</span>
          </div>
          <div className="highlight-item">
            <span className="highlight-icon">🚫</span>
            <span>No data selling</span>
          </div>
          <div className="highlight-item">
            <span className="highlight-icon">⚖️</span>
            <span>Nigerian law</span>
          </div>
        </div>

        <div className="legal-section">
          <h2>1. Information We Collect</h2>
          <p><strong>Account Information:</strong> Name, email, profile picture (via Google)</p>
          <p><strong>Profile Information:</strong> Phone, date of birth, occupation, states (for tax accuracy)</p>
          <p><strong>Financial Information:</strong> Income, expenses, rent (calculated locally)</p>
          <p><strong>Usage Data:</strong> Pages visited, features used (anonymized)</p>
        </div>

        <div className="legal-section">
          <h2>2. How We Use Your Information</h2>
          <p>• To provide tax calculations</p>
          <p>• To authenticate your identity</p>
          <p>• To improve our services</p>
          <p>• To comply with legal obligations</p>
        </div>

        <div className="legal-section">
          <h2>3. Data Sharing</h2>
          <p><strong>We do not sell your personal data.</strong> We only share with:</p>
          <p>• Service providers (hosting, analytics) under strict confidentiality</p>
          <p>• Legal authorities when required by Nigerian law</p>
          <div className="legal-ref">📚 Nigeria Tax Administration Act 2025, Section 43(4) - Data Protection</div>
        </div>

        <div className="legal-section">
          <h2>4. Your Rights</h2>
          <p>• Access your data</p>
          <p>• Correct inaccurate data</p>
          <p>• Delete your account</p>
          <p>• Export your data</p>
          <p>Contact: privacy@zeromumutax.com</p>
        </div>

        <div className="legal-section">
          <h2>5. Contact</h2>
          <p>📧 privacy@zeromumutax.com</p>
          <p>📧 legal@zeromumutax.com</p>
          <p>📍 Abuja, Nigeria</p>
        </div>

        <div className="legal-footer">
          <Link to="/terms" className="legal-footer-link">Terms of Service</Link>
          <span className="legal-footer-sep">•</span>
          <Link to="/" className="legal-footer-link">Return to App</Link>
          <span className="legal-footer-sep">•</span>
          <span className="legal-footer-copy">© 2026 Zero Mumu Tax</span>
        </div>
      </div>

      <style jsx>{`
        .legal-page-container {
          min-height: 100vh;
          background: radial-gradient(circle at 0% 0%, #1A1E24, #252A31);
          padding: 40px 20px;
          display: flex;
          align-items: flex-start;
          justify-content: center;
        }

        .legal-glass-card {
          max-width: 900px;
          width: 100%;
          background: rgba(26, 30, 36, 0.85);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 32px;
          padding: 48px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
          animation: fadeIn 0.5s ease;
        }

        .privacy-highlights {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin: 32px 0;
        }

        .highlight-item {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          padding: 20px 12px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          text-align: center;
          transition: all 0.3s ease;
        }

        .highlight-item:hover {
          background: rgba(11, 79, 108, 0.2);
          border-color: #4299E1;
          transform: translateY(-2px);
        }

        .highlight-icon {
          font-size: 28px;
        }

        .highlight-item span:last-child {
          color: #A0AEC0;
          font-size: 13px;
          font-weight: 500;
        }

        @media (max-width: 768px) {
          .privacy-highlights {
            grid-template-columns: repeat(2, 1fr);
          }
          
          .legal-glass-card {
            padding: 32px 20px;
          }
        }

        @media (max-width: 480px) {
          .privacy-highlights {
            grid-template-columns: 1fr;
          }
        }

        /* Reuse other styles from TermsPage */
        .legal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); }
        .legal-home-link { display: flex; align-items: center; gap: 12px; color: white; text-decoration: none; font-weight: 600; font-size: 18px; opacity: 0.8; transition: opacity 0.2s; }
        .legal-home-link:hover { opacity: 1; }
        .legal-badge { background: linear-gradient(135deg, #0B4F6C, #145C7A); padding: 6px 16px; border-radius: 40px; font-size: 13px; font-weight: 600; color: white; border: 1px solid rgba(255, 255, 255, 0.1); }
        .legal-title { font-size: 36px; font-weight: 700; color: white; margin: 0 0 8px 0; background: linear-gradient(135deg, #FFD700, #FFA500); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
        .legal-last-updated { color: #A0AEC0; font-size: 14px; margin-bottom: 24px; }
        .legal-notice-banner { background: rgba(255, 215, 0, 0.08); border: 1px solid rgba(255, 215, 0, 0.15); border-radius: 16px; padding: 20px; margin-bottom: 32px; display: flex; align-items: center; gap: 16px; color: #CBD5E0; font-size: 15px; }
        .notice-icon { font-size: 24px; }
        .legal-section { margin-bottom: 32px; padding-bottom: 24px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); }
        .legal-section:last-child { border-bottom: none; }
        .legal-section h2 { color: #FFD700; font-size: 20px; font-weight: 600; margin: 0 0 16px 0; }
        .legal-section p { color: #CBD5E0; line-height: 1.7; margin: 0 0 12px 0; font-size: 15px; }
        .legal-ref { background: rgba(66, 153, 225, 0.08); border-left: 3px solid #4299E1; padding: 12px 16px; margin-top: 16px; font-size: 13px; color: #90CDF4; border-radius: 0 8px 8px 0; }
        .legal-footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid rgba(255, 255, 255, 0.08); display: flex; justify-content: center; align-items: center; gap: 16px; flex-wrap: wrap; font-size: 14px; }
        .legal-footer-link { color: #A0AEC0; text-decoration: none; transition: color 0.2s; }
        .legal-footer-link:hover { color: #FFD700; }
        .legal-footer-sep { color: #2D3748; }
        .legal-footer-copy { color: #4A5568; }
        a { color: #FFD700; text-decoration: none; }
        a:hover { text-decoration: underline; }
      `}</style>
    </div>
  );
};

export default PrivacyPage;