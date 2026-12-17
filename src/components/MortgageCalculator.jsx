"use client";

import { useState, useEffect } from "react";

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
  }).format(Math.round(amount));
}

export default function MortgageCalculator({ externalPrice, onDiscussFinancing }) {
  const [price, setPrice] = useState(620000);
  const [downPercent, setDownPercent] = useState(20);
  const [rate, setRate] = useState(6.2);
  const [loanYears, setLoanYears] = useState(30);

  useEffect(() => {
    if (typeof externalPrice === "number" && externalPrice > 0) {
      setPrice(Math.max(50000, Math.min(5000000, externalPrice)));
    }
  }, [externalPrice]);

  const safePrice = Math.max(0, Number(price) || 0);
  const safeDown = Math.min(95, Math.max(0, Number(downPercent) || 0));
  const safeRate = Math.max(0, Number(rate) || 0);

  const downPayment = safePrice * (safeDown / 100);
  const principal = Math.max(0, safePrice - downPayment);
  const months = loanYears * 12;
  const monthlyRate = safeRate / 100 / 12;

  let monthlyPayment = 0;
  if (principal > 0 && months > 0) {
    if (monthlyRate === 0) {
      monthlyPayment = principal / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyPayment = (principal * (monthlyRate * factor)) / (factor - 1);
    }
  }

  const totalPaid = monthlyPayment * months;
  const totalInterest = Math.max(0, totalPaid - principal);

  const circumference = 2 * Math.PI * 70;
  const totalCost = principal + totalInterest;
  const principalRatio = totalCost > 0 ? principal / totalCost : 1;
  const interestRatio = 1 - principalRatio;

  const principalArc = principalRatio * circumference;
  const interestArc = interestRatio * circumference;

  const monthlyFormatted = formatCurrency(monthlyPayment);

  return (
    <section className="section calculator-section" id="calculator">
      <div className="container">
        <div className="section-header-center">
          <p className="eyebrow">Financial Clarity</p>
          <h2 className="section-title">Mortgage &amp; Payment Estimator</h2>
          <p className="section-subtitle">
            Explore monthly principal and interest estimates before you tour. Click &ldquo;Estimate Mortgage&rdquo; on any property to pre-fill its price.
          </p>
        </div>

        <div className="calc-card">
          <div className="calc-controls">
            <div className="calc-field">
              <div className="calc-label-row">
                <label htmlFor="calcPrice">Property Price</label>
                <div className="calc-input-box">
                  <span>$</span>
                  <input
                    type="number"
                    id="calcPrice"
                    min="50000"
                    max="5000000"
                    step="5000"
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
              <input
                type="range"
                id="calcPriceRange"
                min="100000"
                max="2500000"
                step="5000"
                value={Math.min(2500000, safePrice)}
                onChange={(e) => setPrice(Number(e.target.value) || 0)}
                aria-label="Property price slider"
              />
            </div>

            <div className="calc-field">
              <div className="calc-label-row">
                <label htmlFor="calcDown">Down Payment</label>
                <div className="calc-input-box">
                  <input
                    type="number"
                    id="calcDown"
                    min="0"
                    max="80"
                    step="1"
                    value={downPercent}
                    onChange={(e) => setDownPercent(Number(e.target.value) || 0)}
                  />
                  <span>%</span>
                </div>
              </div>
              <input
                type="range"
                id="calcDownRange"
                min="0"
                max="60"
                step="1"
                value={Math.min(60, safeDown)}
                onChange={(e) => setDownPercent(Number(e.target.value) || 0)}
                aria-label="Down payment percentage slider"
              />
            </div>

            <div className="calc-field">
              <div className="calc-label-row">
                <label htmlFor="calcRate">Interest Rate (APR)</label>
                <div className="calc-input-box">
                  <input
                    type="number"
                    id="calcRate"
                    min="0"
                    max="15"
                    step="0.1"
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value) || 0)}
                  />
                  <span>%</span>
                </div>
              </div>
              <input
                type="range"
                id="calcRateRange"
                min="0"
                max="12"
                step="0.1"
                value={Math.min(12, safeRate)}
                onChange={(e) => setRate(Number(e.target.value) || 0)}
                aria-label="Interest rate slider"
              />
            </div>

            <div className="calc-field">
              <span className="calc-term-label">Loan Term</span>
              <div className="term-buttons" role="group" aria-label="Loan term in years">
                {[10, 15, 20, 30].map((years) => (
                  <button
                    key={years}
                    type="button"
                    className={`term-btn ${loanYears === years ? "active" : ""}`}
                    onClick={() => setLoanYears(years)}
                  >
                    {years} yrs
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="calc-summary">
            <div className="calc-chart-wrap">
              <svg className="donut-chart" viewBox="0 0 180 180" aria-hidden="true">
                <circle className="donut-track" cx="90" cy="90" r="70" />
                <circle
                  className="donut-principal"
                  cx="90"
                  cy="90"
                  r="70"
                  style={{
                    strokeDasharray: `${principalArc} ${circumference}`,
                    strokeDashoffset: "0"
                  }}
                />
                <circle
                  className="donut-interest"
                  cx="90"
                  cy="90"
                  r="70"
                  style={{
                    strokeDasharray: `${interestArc} ${circumference}`,
                    strokeDashoffset: `${-principalArc}`
                  }}
                />
              </svg>
              <div className="donut-center">
                <span className="donut-caption">Est. Monthly</span>
                <strong className="donut-amount">{monthlyFormatted}</strong>
                <span className="donut-unit">/ month</span>
              </div>
            </div>

            <div className="calc-legend">
              <div className="legend-item">
                <span className="legend-swatch swatch-principal"></span>
                <span>Principal</span>
                <strong>{Math.round(principalRatio * 100)}%</strong>
              </div>
              <div className="legend-item">
                <span className="legend-swatch swatch-interest"></span>
                <span>Total Interest</span>
                <strong>{Math.round(interestRatio * 100)}%</strong>
              </div>
            </div>

            <div className="calc-breakdown">
              <div className="breakdown-row">
                <span>Down Payment</span>
                <strong>{formatCurrency(downPayment)}</strong>
              </div>
              <div className="breakdown-row">
                <span>Loan Amount</span>
                <strong>{formatCurrency(principal)}</strong>
              </div>
              <div className="breakdown-row">
                <span>Total Interest Paid</span>
                <strong>{formatCurrency(totalInterest)}</strong>
              </div>
            </div>

            <a
              href="#contact"
              className="btn btn-gold calc-cta"
              onClick={() =>
                onDiscussFinancing({
                  price: safePrice,
                  downPercent: safeDown,
                  loanYears,
                  monthlyFormatted
                })
              }
            >
              Discuss Financing with Minhaz
            </a>
            <p className="calc-note">
              Principal &amp; interest estimate only. Taxes, HOA, and homeowner insurance vary by property.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
