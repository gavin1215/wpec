import { useState, useRef, useCallback } from 'react';
import { ViewState, AnswerRecord, Scenario, CustomerRole } from './types';
import { GenerateFeedbackOutput, FeedbackMode } from './services/ai/types';
import { aiService, getAiStatus } from './services/ai/aiService';
import Dashboard from './views/Dashboard';
import ScenarioSelection from './views/ScenarioSelection';
import CustomerRoleSelection from './views/CustomerRoleSelection';
import TrainingBrief from './views/TrainingBrief';
import ConversationPractice from './views/ConversationPractice';
import FeedbackPanel from './views/FeedbackPanel';
import TrainingSummary from './views/TrainingSummary';
import PhraseLibrary from './views/PhraseLibrary';
import TrainingHistory from './views/TrainingHistory';
import scenarios from './data/scenarios.json';
import roles from './data/customer-roles.json';

const allScenarios = scenarios as Scenario[];
const allRoles = roles as CustomerRole[];

function getScenarioRounds(scenarioId: string): number {
  const scenario = allScenarios.find((s) => s.id === scenarioId);
  if (!scenario) return 3;
  return Math.min(scenario.sampleQuestions.length, 5);
}

export default function App() {
  const [view, setView] = useState<ViewState>({ view: 'dashboard' });

  // v0.5: feedback mode and full feedback tracking
  const feedbackModeRef = useRef<FeedbackMode>('detailed');
  const fullFeedbackRef = useRef<GenerateFeedbackOutput | undefined>(undefined);
  const lastQuestionRef = useRef<string>('');
  const lastUserAnswerRef = useRef<string>('');

  const renderView = () => {
    switch (view.view) {
      case 'dashboard':
        return (
          <Dashboard
            onStart={() => setView({ view: 'scenarios' })}
            onViewPhrases={() => setView({ view: 'phrases' })}
            onStartScenario={(scenarioId, ctx) => setView({ view: 'roles', scenarioId, trainingContext: { recommendationReason: ctx.recommendationReason, practiceFocus: ctx.practiceFocus, relatedWeaknesses: ctx.relatedWeaknesses, scenarioTitle: ctx.scenarioTitle } })}
            onViewHistory={() => setView({ view: 'history' })}
          />
        );

      case 'scenarios':
        return (
          <ScenarioSelection
            onSelect={(scenarioId) => setView({ view: 'roles', scenarioId })}
            onBack={() => setView({ view: 'dashboard' })}
          />
        );

      case 'roles':
        return (
          <CustomerRoleSelection
            onSelect={(roleId) => setView({ view: 'brief', scenarioId: view.scenarioId, roleId, trainingContext: view.trainingContext })}
            onBack={() => setView({ view: 'scenarios' })}
          />
        );

      case 'brief':
        return (
          <TrainingBrief
            scenarioId={view.scenarioId}
            roleId={view.roleId}
            trainingContext={view.trainingContext}
            onStart={() => {
              feedbackModeRef.current = 'detailed';
              setView({
                view: 'conversation',
                scenarioId: view.scenarioId,
                roleId: view.roleId,
                questionIndex: 0,
                answers: [],
                trainingContext: view.trainingContext,
              });
            }}
            onBack={() => setView({ view: 'roles', scenarioId: view.scenarioId, trainingContext: view.trainingContext })}
          />
        );

      case 'conversation': {
        const totalRounds = getScenarioRounds(view.scenarioId);
        const handleSubmit = (answer: AnswerRecord) => {
          const newAnswers = [...view.answers, answer];
          setView({
            view: 'feedback',
            scenarioId: view.scenarioId,
            roleId: view.roleId,
            questionIndex: view.questionIndex,
            answers: newAnswers,
            currentAnswer: answer,
            trainingContext: view.trainingContext,
          });
        };

        return (
          <ConversationPractice
            scenarioId={view.scenarioId}
            roleId={view.roleId}
            answers={view.answers}
            totalRounds={totalRounds}
            trainingContext={view.trainingContext}
            onSubmit={handleSubmit}
            onBack={() => setView({ view: 'brief', scenarioId: view.scenarioId, roleId: view.roleId, trainingContext: view.trainingContext })}
          />
        );
      }

      case 'feedback': {
        const totalRounds = getScenarioRounds(view.scenarioId);
        const isLast = view.answers.length >= totalRounds;

        const handleRegenerate = async (): Promise<GenerateFeedbackOutput | null> => {
          const scenario = allScenarios.find((s) => s.id === view.scenarioId);
          const role = allRoles.find((r) => r.id === view.roleId);
          if (!scenario || !role) return null;

          try {
            const feedback = await aiService.generateFeedback({
              scenario,
              customerRole: role,
              customerQuestion: view.currentAnswer.question,
              userAnswer: view.currentAnswer.userAnswer,
              previousTurns: view.answers.slice(0, -1).map((a) => ({
                question: a.question,
                userAnswer: a.userAnswer,
                improvedAnswer: a.improvedAnswer,
                note: a.note,
                usefulPhrase: a.usefulPhrase,
              })),
              mode: feedbackModeRef.current,
              inputMethod: view.currentAnswer.inputMethod,
            });
            fullFeedbackRef.current = feedback;
            return feedback;
          } catch (err) {
            console.warn('[App] Regenerate feedback failed:', err);
            return null;
          }
        };

        return (
          <FeedbackPanel
            answer={view.currentAnswer}
            scenarioId={view.scenarioId}
            currentRound={view.answers.length}
            totalRounds={totalRounds}
            isLast={isLast}
            fullFeedback={fullFeedbackRef.current}
            onRegenerate={handleRegenerate}
            onContinue={() => {
              fullFeedbackRef.current = undefined;
              setView({
                view: 'conversation',
                scenarioId: view.scenarioId,
                roleId: view.roleId,
                questionIndex: view.questionIndex + 1,
                answers: view.answers,
                trainingContext: view.trainingContext,
              });
            }}
            onFinish={() =>
              setView({
                view: 'summary',
                scenarioId: view.scenarioId,
                roleId: view.roleId,
                answers: view.answers,
                trainingContext: view.trainingContext,
              })
            }
          />
        );
      }

      case 'summary':
        return (
          <TrainingSummary
            scenarioId={view.scenarioId}
            roleId={view.roleId}
            answers={view.answers}
            trainingContext={view.trainingContext}
            onHome={() => setView({ view: 'dashboard' })}
            onViewPhrases={() => setView({ view: 'phrases' })}
            onViewHistory={() => setView({ view: 'history' })}
          />
        );

      case 'phrases':
        return <PhraseLibrary onBack={() => setView({ view: 'dashboard' })} />;

      case 'history':
        return <TrainingHistory onBack={() => setView({ view: 'dashboard' })} />;

      default:
        return <Dashboard
          onStart={() => setView({ view: 'scenarios' })}
          onStartScenario={(scenarioId, ctx) => setView({ view: 'roles', scenarioId, trainingContext: { recommendationReason: ctx.recommendationReason, practiceFocus: ctx.practiceFocus, relatedWeaknesses: ctx.relatedWeaknesses, scenarioTitle: ctx.scenarioTitle } })}
          onViewPhrases={() => setView({ view: 'phrases' })}
          onViewHistory={() => setView({ view: 'history' })}
        />;
    }
  };

  const status = getAiStatus();
  const modeLabel = status.hasFallenBack
    ? 'Mock'
    : status.configuredMode === 'api'
      ? 'MiMo AI'
      : 'Mock';
  const modeClass = status.hasFallenBack
    ? 'mode-mock'
    : status.configuredMode === 'api'
      ? 'mode-api'
      : 'mode-mock';

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <button
            onClick={() => setView({ view: 'dashboard' })}
            className="header-logo"
          >
            WPEC
          </button>
          <nav className="header-nav">
            <button
              onClick={() => setView({ view: 'dashboard' })}
              className={`nav-link ${view.view === 'dashboard' ? 'active' : ''}`}
            >
              首页
            </button>
            <button
              onClick={() => setView({ view: 'scenarios' })}
              className={`nav-link ${['scenarios', 'roles', 'brief', 'conversation', 'feedback', 'summary'].includes(view.view) ? 'active' : ''}`}
            >
              训练
            </button>
            <button
              onClick={() => setView({ view: 'phrases' })}
              className={`nav-link ${view.view === 'phrases' ? 'active' : ''}`}
            >
              话术库
            </button>
            <button
              onClick={() => setView({ view: 'history' })}
              className={`nav-link ${view.view === 'history' ? 'active' : ''}`}
            >
              记录
            </button>
            <span className={`mode-indicator ${modeClass}`} title={status.hasFallenBack ? 'API 不可用，已降级到 Mock' : ''}>
              {modeLabel}
            </span>
          </nav>
        </div>
      </header>
      <main className="app-main">
        {renderView()}
      </main>
    </div>
  );
}
