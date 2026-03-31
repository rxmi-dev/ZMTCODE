import React from 'react';
import { Link } from 'react-router-dom';
import NigerianLogo from '../components/Logo/NigerianLogo';

const TermsPage = () => {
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

        <h1 className="legal-title">Terms of Service</h1>
        <p className="legal-last-updated">Last Updated: March 5, 2026</p>

        <div className="legal-notice-banner">
          <span className="notice-icon">⚖️</span>
          <span>By using Zero Mumu Tax, you agree to these Terms. Please read carefully.</span>
        </div>

        <div className="legal-section">
          <h2>1. Introduction & Acceptance</h2>
          <p>Zero Mumu Tax ("we," "us," "our") is a tax estimation tool provided for informational purposes only. We are not a law firm, accounting firm, or tax advisory service. By accessing or using the App, you agree to these Terms and all applicable Nigerian laws.</p>
          <div className="legal-ref">📚 Nigeria Tax Administration Act 2025, Section 43</div>
        </div>

        <div className="legal-section">
          <h2>2. No Professional Advice</h2>
          <p><strong>Zero Mumu Tax provides ESTIMATES ONLY.</strong> We do not provide legal, accounting, tax, or financial advice. Nothing in the App constitutes professional advice or creates a professional-client relationship. You should consult with a qualified tax professional before making any decisions based on our calculations.</p>
        </div>

        <div className="legal-section">
          <h2>3. Not a Filing Service</h2>
          <p>The App does not file taxes with the Nigeria Revenue Service (NRS), any State Internal Revenue Service (SIRS), or any government agency. You are solely responsible for filing your own tax returns.</p>
        </div>

        <div className="legal-section">
          <h2>4. No Government Affiliation</h2>
          <p>Zero Mumu Tax is an independent application. We are not affiliated with, endorsed by, or acting on behalf of the Nigeria Revenue Service (NRS), the Federal Ministry of Finance, or any Nigerian government agency.</p>
        </div>

        <div className="legal-section">
          <h2>5. Accuracy Disclaimer</h2>
          <p>All tax calculations are based on publicly available information from the Nigeria Tax Act 2025 and official government sources. While we strive for accuracy, we make no warranties, express or implied, regarding the completeness, accuracy, or reliability of any calculations or information provided. Tax laws are complex and subject to change.</p>
        </div>

        <div className="legal-section">
          <h2>6. Limitation of Liability</h2>
          <p>To the maximum extent permitted by Nigerian law, Zero Mumu Tax shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, tax penalties, or additional tax assessments imposed by any government authority. Our total liability to you shall not exceed the amount you paid to us in the 12 months preceding any claim.</p>
        </div>

        <div className="legal-section">
          <h2>7. Governing Law</h2>
          <p>These Terms shall be governed by the laws of the Federal Republic of Nigeria. Any disputes shall be resolved exclusively in the courts of Abuja, Nigeria.</p>
        </div>

        <div className="legal-section">
          <h2>8. Contact</h2>
          <p>For questions about these Terms: <a href="mailto:legal@zeromumutax.com">legal@zeromumutax.com</a></p>
        </div>

        <div className="legal-footer">
          <Link to="/privacy" className="legal-footer-link">Privacy Policy</Link>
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

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .legal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 32px;
          padding-bottom: 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .legal-home-link {
          display: flex;
          align-items: center;
          gap: 12px;
          color: white;
          text-decoration: none;
          font-weight: 600;
          font-size: 18px;
          transition: opacity 0.2s;
          opacity: 0.8;
        }

        .legal-home-link:hover {
          opacity: 1;
        }

        .legal-badge {
          background: linear-gradient(135deg, #0B4F6C, #145C7A);
          padding: 6px 16px;
          border-radius: 40px;
          font-size: 13px;
          font-weight: 600;
          color: white;
          letter-spacing: 0.5px;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .legal-title {
          font-size: 36px;
          font-weight: 700;
          color: white;
          margin: 0 0 8px 0;
          background: linear-gradient(135deg, #FFD700, #FFA500);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .legal-last-updated {
          color: #A0AEC0;
          font-size: 14px;
          margin-bottom: 24px;
        }

        .legal-notice-banner {
          background: rgba(255, 215, 0, 0.08);
          border: 1px solid rgba(255, 215, 0, 0.15);
          border-radius: 16px;
          padding: 20px;
          margin-bottom: 32px;
          display: flex;
          align-items: center;
          gap: 16px;
          color: #CBD5E0;
          font-size: 15px;
        }

        .notice-icon {
          font-size: 24px;
        }

        .legal-section {
          margin-bottom: 32px;
          padding-bottom: 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }

        .legal-section:last-child {
          border-bottom: none;
          margin-bottom: 0;
          padding-bottom: 0;
        }

        .legal-section h2 {
          color: #FFD700;
          font-size: 20px;
          font-weight: 600;
          margin: 0 0 16px 0;
        }

        .legal-section p {
          color: #CBD5E0;
          line-height: 1.7;
          margin: 0 0 12px 0;
          font-size: 15px;
        }

        .legal-ref {
          background: rgba(66, 153, 225, 0.08);
          border-left: 3px solid #4299E1;
          padding: 12px 16px;
          margin-top: 16px;
          font-size: 13px;
          color: #90CDF4;
          border-radius: 0 8px 8px 0;
        }

        .legal-footer {
          margin-top: 48px;
          padding-top: 24px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
          flex-wrap: wrap;
          font-size: 14px;
        }

        .legal-footer-link {
          color: #A0AEC0;
          text-decoration: none;
          transition: color 0.2s;
        }

        .legal-footer-link:hover {
          color: #FFD700;
        }

        .legal-footer-sep {
          color: #2D3748;
        }

        .legal-footer-copy {
          color: #4A5568;
        }

        a {
          color: #FFD700;
          text-decoration: none;
        }

        a:hover {
          text-decoration: underline;
        }

        @media (max-width: 768px) {
          .legal-glass-card {
            padding: 32px 20px;
          }
          
          .legal-title {
            font-size: 28px;
          }
          
          .legal-header {
            flex-direction: column;
            gap: 16px;
            align-items: flex-start;
          }
          
          .legal-footer {
            flex-direction: column;
            gap: 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default TermsPage;