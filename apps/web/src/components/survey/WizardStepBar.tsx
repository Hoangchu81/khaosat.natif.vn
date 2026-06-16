'use client';

import Link from 'next/link';

const STEPS = [
  { step: 1, label: 'Thông tin đơn vị', href: '/survey' },
  { step: 2, label: 'Chọn nhu cầu', href: '/survey/step2' },
  { step: 3, label: 'Khai báo chi tiết', href: '/survey/step3' },
  { step: 4, label: 'Cam kết & Nộp', href: '/survey/step4' },
];

interface Props {
  currentStep: 1 | 2 | 3 | 4;
}

export function WizardStepBar({ currentStep }: Props) {
  return (
    <nav aria-label="Tiến trình nộp hồ sơ" className="flex items-center mt-3 gap-1 overflow-x-auto pb-0.5">
      {STEPS.map(({ step, label, href }, i) => {
        const done = step < currentStep;
        const active = step === currentStep;

        const circle = done ? (
          <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
            <svg className="w-3.5 h-3.5 text-blue-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        ) : active ? (
          <span className="w-6 h-6 rounded-full bg-white text-blue-800 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {step}
          </span>
        ) : (
          <span className="w-6 h-6 rounded-full border border-blue-400 text-blue-300 flex items-center justify-center text-xs flex-shrink-0">
            {step}
          </span>
        );

        const labelEl = (
          <span className={`hidden sm:inline text-xs ${active ? 'font-semibold text-white' : done ? 'text-white' : 'text-blue-300'}`}>
            {label}
          </span>
        );

        return (
          <div key={step} className="flex items-center gap-1 flex-shrink-0">
            {i > 0 && (
              <div className={`h-0.5 w-6 flex-shrink-0 ${done ? 'bg-white/60' : 'bg-blue-600'}`} />
            )}
            {done ? (
              <Link href={href} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                {circle}
                {labelEl}
              </Link>
            ) : (
              <div className="flex items-center gap-1.5">
                {circle}
                {labelEl}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
