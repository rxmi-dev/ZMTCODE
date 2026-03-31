// frontend-NL/src/components/LandingPage.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PITCalculator from './Calculators/PITCalculator/PITForm';
import NigerianLogo from './Logo/NigerianLogo';

const LandingPage = ({ onSignInClick }) => {
  const [showCalculator, setShowCalculator] = useState(true);

  return (
    <div className="landing-container">
      {/* Header */}
      <header className="landing-header">
        <div className="logo-container">
          <NigerianLogo />
          <div>
            <h1>ZERO MUMU TAX</h1>
            <p className="subtitle">NTA 2025 • Nigeria Revenue Service</p>
          </div>
        </div>
        <button className="sign-in-btn" onClick={onSignInClick}>
          SIGN IN
        </button>
      </header>

      {/* Free PIT Calculator Section */}
      <div className="free-calculator-section">
        <h2>FREE PERSONAL INCOME TAX CALCULATOR</h2>
        <p className="free-subtitle">Calculate your annual tax instantly – no sign in required</p>
        
        <div className="calculator-wrapper">
          <PITCalculator 
            isPublic={true}
            onSignInRequired={onSignInClick}
          />
        </div>

        {/* Tips Section */}
        <div className="tips-section">
          <div className="tip-card">
            <div className="tip-icon">💡</div>
            <div className="tip-content">
              <h3>You could save up to ₦500,000 with rent relief!</h3>
              <p>Calculate your exact rent relief – sign in for free.</p>
              <button className="tip-btn" onClick={onSignInClick}>
                SIGN IN TO CALCULATE →
              </button>
            </div>
          </div>

          <div className="tip-card">
            <div className="tip-icon">📊</div>
            <div className="tip-content">
              <h3>Track daily sales to know your tax in real-time</h3>
              <p>Get a free business dashboard when you sign up.</p>
              <button className="tip-btn" onClick={onSignInClick}>
                SIGN IN FOR FREE DASHBOARD →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Locked Calculators Section */}
      <div className="locked-calculators">
  <h2>OTHER CALCULATORS (SIGN IN REQUIRED)</h2>
  <div className="calculators-grid">
    <div className="locked-card">
      <div className="lock-icon">🔒</div>
      <h3>COMPANY INCOME TAX CALCULATOR</h3>
      <p>Calculate tax for registered businesses</p>
      <div className="credit-cost">4 CREDITS</div> {/* Was 3 */}
      <button className="locked-btn" onClick={onSignInClick}>SIGN IN TO ACCESS</button>
    </div>

    <div className="locked-card">
      <div className="lock-icon">🔒</div>
      <h3>VALUE ADDED TAX CALCULATOR</h3>
      <p>Calculate VAT on goods and services</p>
      <div className="credit-cost">3 CREDITS</div> {/* Was 2 */}
      <button className="locked-btn" onClick={onSignInClick}>SIGN IN TO ACCESS</button>
    </div>

    <div className="locked-card">
      <div className="lock-icon">🔒</div>
      <h3>WITHHOLDING TAX FINDER</h3>
      <p>Find correct WHT rates for payments</p>
      <div className="credit-cost">3 CREDITS</div> {/* Was 2 */}
      <button className="locked-btn" onClick={onSignInClick}>SIGN IN TO ACCESS</button>
    </div>

    <div className="locked-card">
      <div className="lock-icon">🔒</div>
      <h3>RENT RELIEF CALCULATOR</h3>
      <p>Calculate your rent relief claim</p>
      <div className="credit-cost">3 CREDITS</div> {/* Was 1 */}
      <button className="locked-btn" onClick={onSignInClick}>SIGN IN TO ACCESS</button>
    </div>

    <div className="locked-card">
      <div className="lock-icon">🔒</div>
      <h3>COMPREHENSIVE TAX REPORT</h3>
      <p>Generate complete filing reports</p>
      <div className="credit-cost">5 CREDITS</div> {/* Was 5 (unchanged) */}
      <button className="locked-btn" onClick={onSignInClick}>SIGN IN TO ACCESS</button>
    </div>

    <div className="locked-card">
      <div className="lock-icon">🔒</div>
      <h3>WHAT-IF COMPARISON</h3>
      <p>Compare different tax scenarios</p>
      <div className="credit-cost">4 CREDITS</div> {/* Was 4 (unchanged) */}
      <button className="locked-btn" onClick={onSignInClick}>SIGN IN TO ACCESS</button>
    </div>
        </div>
      </div>

      {/* Free Guidance Section */}
      <div className="guidance-section">
  <h2>NIGERIA REVENUE SERVICE – TAX FILING GUIDE</h2>
  <p>Learn about deadlines, penalties, and how to file your taxes correctly</p>
  <Link to="/guidance" className="guidance-btn">
    OPEN GUIDANCE →
  </Link>
</div>

      <style>{`
        .landing-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }

        .landing-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 40px;
          padding: 20px 0;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }

        .sign-in-btn {
          padding: 12px 32px;
          background: linear-gradient(135deg, #0B4F6C, #145C7A);
          border: none;
          border-radius: 40px;
          color: white;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .sign-in-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(11, 79, 108, 0.3);
        }

        .free-calculator-section {
          margin-bottom: 60px;
        }

        h2 {
          color: #FFD700;
          font-size: 24px;
          margin-bottom: 16px;
          text-align: center;
        }

        .free-subtitle {
          color: #A0AEC0;
          text-align: center;
          margin-bottom: 32px;
        }

        .calculator-wrapper {
          background: rgba(26, 30, 36, 0.8);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 24px;
          padding: 32px;
          margin-bottom: 32px;
        }

        .tips-section {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-top: 32px;
        }

        .tip-card {
          display: flex;
          gap: 20px;
          background: rgba(11, 79, 108, 0.1);
          border: 1px solid rgba(11, 79, 108, 0.3);
          border-radius: 16px;
          padding: 24px;
        }

        .tip-icon {
          font-size: 32px;
        }

        .tip-content h3 {
          color: white;
          margin: 0 0 8px 0;
          font-size: 18px;
        }

        .tip-content p {
          color: #A0AEC0;
          margin: 0 0 16px 0;
        }

        .tip-btn {
          background: none;
          border: none;
          color: #FFD700;
          cursor: pointer;
          padding: 0;
          font-weight: 600;
        }

        .locked-calculators {
          margin-bottom: 60px;
        }

        .calculators-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 20px;
          margin-top: 24px;
        }

        .locked-card {
          background: rgba(0, 0, 0, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          padding: 24px;
          text-align: center;
        }

        .lock-icon {
          font-size: 32px;
          margin-bottom: 12px;
        }

        .locked-card h3 {
          color: white;
          font-size: 16px;
          margin: 0 0 8px 0;
        }

        .locked-card p {
          color: #A0AEC0;
          font-size: 13px;
          margin: 0 0 12px 0;
        }

        .credit-cost {
          display: inline-block;
          padding: 4px 12px;
          background: rgba(255, 215, 0, 0.1);
          border-radius: 40px;
          color: #FFD700;
          font-size: 12px;
          margin-bottom: 16px;
        }

        .locked-btn {
          width: 100%;
          padding: 12px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: white;
          cursor: pointer;
        }

        .guidance-section {
          text-align: center;
          padding: 40px;
          background: rgba(11, 79, 108, 0.05);
          border: 1px solid rgba(11, 79, 108, 0.2);
          border-radius: 16px;
        }

        .guidance-btn {
          display: inline-block;
          padding: 16px 48px;
          background: linear-gradient(135deg, #0B4F6C, #145C7A);
          border-radius: 40px;
          color: white;
          text-decoration: none;
          font-weight: 600;
          margin-top: 16px;
        }

        @media (max-width: 768px) {
          .tips-section {
            grid-template-columns: 1fr;
          }
          
          .calculators-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default LandingPage;