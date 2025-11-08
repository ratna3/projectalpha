/**
 * Model Selector Component
 * 
 * Allows users to choose which Claude model to use
 */

import { useState } from 'react';
import { CLAUDE_MODELS, ClaudeModel, ClaudeModelInfo } from '../../services/puterAI';

interface ModelSelectorProps {
  selectedModel: ClaudeModel;
  onModelChange: (model: ClaudeModel) => void;
  compact?: boolean;
}

export function ModelSelector({ selectedModel, onModelChange, compact = false }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const currentModel = CLAUDE_MODELS.find(m => m.id === selectedModel) || CLAUDE_MODELS[2];

  const getSpeedColor = (speed: ClaudeModelInfo['speed']) => {
    switch (speed) {
      case 'fastest': return 'text-green-500';
      case 'fast': return 'text-blue-500';
      case 'balanced': return 'text-yellow-500';
      case 'powerful': return 'text-orange-500';
      case 'most-powerful': return 'text-red-500';
    }
  };

  const getCostColor = (cost: ClaudeModelInfo['costTier']) => {
    switch (cost) {
      case 'low': return 'text-green-500';
      case 'medium': return 'text-yellow-500';
      case 'high': return 'text-orange-500';
    }
  };

  if (compact) {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <span className="font-medium">{currentModel.name}</span>
          <svg className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
            <div className="absolute top-full left-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20">
              <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Select AI Model</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Choose based on task complexity</p>
              </div>
              <div className="p-2 max-h-96 overflow-y-auto">
                {CLAUDE_MODELS.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      onModelChange(model.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      model.id === selectedModel
                        ? 'bg-purple-50 dark:bg-purple-900/20 border-2 border-purple-500'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700 border-2 border-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="font-medium text-sm text-gray-900 dark:text-white">
                          {model.name}
                          {model.id === 'claude-sonnet-4-5' && (
                            <span className="ml-2 text-xs bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full">
                              Recommended
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          {model.description}
                        </div>
                        <div className="flex items-center gap-3 mt-2">
                          <span className={`text-xs font-medium ${getSpeedColor(model.speed)}`}>
                            {model.speed === 'fastest' && '⚡ Fastest'}
                            {model.speed === 'fast' && '🚀 Fast'}
                            {model.speed === 'balanced' && '⚖️ Balanced'}
                            {model.speed === 'powerful' && '💪 Powerful'}
                            {model.speed === 'most-powerful' && '🔥 Most Powerful'}
                          </span>
                          <span className={`text-xs ${getCostColor(model.costTier)}`}>
                            {model.costTier === 'low' && '💰 Low Cost'}
                            {model.costTier === 'medium' && '💵 Medium Cost'}
                            {model.costTier === 'high' && '💎 Premium'}
                          </span>
                        </div>
                      </div>
                      {model.id === selectedModel && (
                        <svg className="w-5 h-5 text-purple-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                  </button>
                ))}
              </div>
              <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  ✨ <strong>Free & Unlimited</strong> - Powered by Puter.js
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Full size version for settings/preferences
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-900 dark:text-white">
          AI Model
        </label>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Free & Unlimited via Puter.js
        </span>
      </div>
      
      <div className="space-y-2">
        {CLAUDE_MODELS.map((model) => (
          <button
            key={model.id}
            onClick={() => onModelChange(model.id)}
            className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
              model.id === selectedModel
                ? 'bg-purple-50 dark:bg-purple-900/20 border-purple-500'
                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="font-medium text-gray-900 dark:text-white">
                  {model.name}
                  {model.id === 'claude-sonnet-4-5' && (
                    <span className="ml-2 text-xs bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-full">
                      Recommended
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {model.description}
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <span className={`text-sm font-medium ${getSpeedColor(model.speed)}`}>
                    {model.speed.charAt(0).toUpperCase() + model.speed.slice(1).replace('-', ' ')}
                  </span>
                  <span className={`text-sm ${getCostColor(model.costTier)}`}>
                    {model.costTier.charAt(0).toUpperCase() + model.costTier.slice(1)} Cost
                  </span>
                </div>
              </div>
              {model.id === selectedModel && (
                <svg className="w-6 h-6 text-purple-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
