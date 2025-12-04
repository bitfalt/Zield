'use client';

import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

interface Step {
  id: string;
  label: string;
}

interface StepProgressProps {
  steps: Step[];
  currentStep: string;
  failedStep?: string;
}

export function StepProgress({ steps, currentStep, failedStep }: StepProgressProps) {
  const currentIndex = steps.findIndex((s) => s.id === currentStep);
  const failedIndex = failedStep ? steps.findIndex((s) => s.id === failedStep) : -1;

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isFailed = index === failedIndex;
          const isPending = index > currentIndex;

          return (
            <div key={step.id} className="flex items-center flex-1">
              {/* Step Circle */}
              <div className="flex flex-col items-center">
                <motion.div
                  initial={false}
                  animate={{
                    scale: isCurrent ? 1.1 : 1,
                    backgroundColor: isFailed
                      ? 'rgb(239 68 68 / 0.2)'
                      : isCompleted
                        ? 'rgb(16 185 129 / 0.2)'
                        : isCurrent
                          ? 'rgb(245 158 11 / 0.2)'
                          : 'rgb(51 65 85 / 0.5)',
                    borderColor: isFailed
                      ? 'rgb(239 68 68 / 0.5)'
                      : isCompleted
                        ? 'rgb(16 185 129 / 0.5)'
                        : isCurrent
                          ? 'rgb(245 158 11 / 0.5)'
                          : 'rgb(71 85 105 / 0.5)',
                  }}
                  className="w-10 h-10 rounded-full border-2 flex items-center justify-center"
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5 text-emerald-400" />
                  ) : isCurrent ? (
                    <Loader2 className="w-5 h-5 text-amber-400 animate-spin" />
                  ) : isFailed ? (
                    <span className="text-red-400 text-sm font-bold">!</span>
                  ) : (
                    <span className="text-vault-500 text-sm font-medium">
                      {index + 1}
                    </span>
                  )}
                </motion.div>
                <span
                  className={`mt-2 text-xs font-medium ${
                    isFailed
                      ? 'text-red-400'
                      : isCompleted
                        ? 'text-emerald-400'
                        : isCurrent
                          ? 'text-amber-400'
                          : 'text-vault-500'
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="flex-1 h-0.5 mx-2 mt-[-1.5rem]">
                  <motion.div
                    initial={false}
                    animate={{
                      backgroundColor: isCompleted
                        ? 'rgb(16 185 129 / 0.5)'
                        : 'rgb(51 65 85 / 0.3)',
                    }}
                    className="h-full rounded-full"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

