import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BookOpenCheck,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  LineChart,
  NotebookText,
  Sparkles,
  Target,
} from 'lucide-react';
import './styles.css';
import { aiFeedback, questions, studentProfile } from './sampleData';

const moduleLabels = {
  reading: '阅读理解',
  cloze: '完形填空',
  grammar: '语法填空',
  writing: '写作表达',
};

const moduleAccent = {
  reading: '#2563eb',
  cloze: '#0f766e',
  grammar: '#7c3aed',
  writing: '#c2410c',
};

function scoreByModule(answers) {
  const grouped = questions.reduce((acc, question) => {
    if (!acc[question.module]) {
      acc[question.module] = { correct: 0, total: 0 };
    }
    acc[question.module].total += 1;
    if (answers[question.id] === question.answer) {
      acc[question.module].correct += 1;
    }
    return acc;
  }, {});

  return Object.fromEntries(
    Object.entries(grouped).map(([module, result]) => [
      module,
      Math.round((result.correct / result.total) * 100),
    ]),
  );
}

function getWeakModules(scores) {
  return Object.entries(scores)
    .sort((a, b) => a[1] - b[1])
    .map(([module]) => module);
}

function getWrongQuestions(answers) {
  return questions.filter((question) => answers[question.id] && answers[question.id] !== question.answer);
}

function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [practiceAnswers, setPracticeAnswers] = useState({});
  const [reviewedQuestions, setReviewedQuestions] = useState([]);

  const moduleScores = useMemo(() => (submitted ? scoreByModule(answers) : studentProfile.moduleScores), [answers, submitted]);
  const weakModules = useMemo(() => getWeakModules(moduleScores), [moduleScores]);
  const recommendedQuestions = useMemo(() => {
    const weakSet = new Set(weakModules.slice(0, 2));
    return questions.filter((question) => weakSet.has(question.module));
  }, [weakModules]);
  const wrongQuestions = useMemo(() => {
    const diagnosticWrongs = getWrongQuestions(answers);
    const practiceWrongs = questions.filter(
      (question) => practiceAnswers[question.id] && practiceAnswers[question.id] !== question.answer,
    );
    const merged = [...diagnosticWrongs, ...practiceWrongs, ...reviewedQuestions];
    return Array.from(new Map(merged.map((question) => [question.id, question])).values());
  }, [answers, practiceAnswers, reviewedQuestions]);

  const completedDiagnostic = Object.keys(answers).length;
  const diagnosticPercent = Math.round((completedDiagnostic / questions.length) * 100);
  const overallScore = Math.round(Object.values(moduleScores).reduce((sum, score) => sum + score, 0) / Object.values(moduleScores).length);

  function handleSubmitDiagnostic() {
    setSubmitted(true);
    setActiveView('practice');
  }

  function handlePracticeAnswer(question, option) {
    setPracticeAnswers((current) => ({ ...current, [question.id]: option }));
    if (option !== question.answer) {
      setReviewedQuestions((current) => {
        if (current.some((item) => item.id === question.id)) return current;
        return [...current, question];
      });
    }
  }

  const navItems = [
    ['dashboard', '仪表盘', LineChart],
    ['diagnostic', '诊断测评', ClipboardList],
    ['practice', '个性练习', BookOpenCheck],
    ['notebook', '错题本', NotebookText],
  ];

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={24} /></div>
          <div>
            <p>AI Gaokao English</p>
            <strong>自学提分工作台</strong>
          </div>
        </div>
        <nav className="nav">
          {navItems.map(([key, label, Icon]) => (
            <button
              className={activeView === key ? 'nav-button active' : 'nav-button'}
              key={key}
              onClick={() => setActiveView(key)}
              type="button"
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <Sparkles size={18} />
          <span>样例内容仅用于演示题型结构，正式上线需替换为授权或自建题库。</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">高考英语 · 诊断驱动</p>
            <h1>{studentProfile.name} 的提分计划</h1>
          </div>
          <div className="target-pill">
            <Target size={18} />
            目标 {studentProfile.targetScore} 分
          </div>
        </header>

        {activeView === 'dashboard' && (
          <Dashboard
            diagnosticPercent={diagnosticPercent}
            moduleScores={moduleScores}
            overallScore={overallScore}
            setActiveView={setActiveView}
            submitted={submitted}
            weakModules={weakModules}
          />
        )}

        {activeView === 'diagnostic' && (
          <Diagnostic
            answers={answers}
            diagnosticPercent={diagnosticPercent}
            handleSubmitDiagnostic={handleSubmitDiagnostic}
            setAnswers={setAnswers}
            submitted={submitted}
          />
        )}

        {activeView === 'practice' && (
          <Practice
            handlePracticeAnswer={handlePracticeAnswer}
            practiceAnswers={practiceAnswers}
            recommendedQuestions={recommendedQuestions}
            submitted={submitted}
            weakModules={weakModules}
          />
        )}

        {activeView === 'notebook' && <Notebook questions={wrongQuestions} />}
      </section>
    </main>
  );
}

function Dashboard({ diagnosticPercent, moduleScores, overallScore, setActiveView, submitted, weakModules }) {
  const primaryWeakModule = weakModules[0];

  return (
    <div className="view-grid">
      <section className="panel hero-panel">
        <div>
          <p className="eyebrow">当前水平</p>
          <h2>{submitted ? `${overallScore}% 模块掌握度` : `${studentProfile.currentScore} 分模拟水平`}</h2>
          <p className="muted">
            {submitted
              ? `诊断显示当前最需要补强的是${moduleLabels[primaryWeakModule]}。`
              : '先完成一组短诊断题，系统会自动生成薄弱点画像和练习路径。'}
          </p>
        </div>
        <button className="primary-action" onClick={() => setActiveView(submitted ? 'practice' : 'diagnostic')} type="button">
          {submitted ? '进入推荐练习' : '开始诊断'}
        </button>
      </section>

      <section className="stats-row">
        <MetricCard label="诊断进度" value={`${diagnosticPercent}%`} detail="完成后解锁推荐路径" icon={ClipboardList} />
        <MetricCard label="今日任务" value="4 组" detail="阅读 2 · 语法 1 · 写作 1" icon={CheckCircle2} />
        <MetricCard label="预计提升" value="+8 分" detail="基于薄弱题型训练" icon={BrainCircuit} />
      </section>

      <section className="panel module-panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">能力画像</p>
            <h2>模块掌握情况</h2>
          </div>
          <span>{submitted ? '已根据诊断更新' : '使用初始画像'}</span>
        </div>
        <div className="module-list">
          {Object.entries(moduleScores).map(([module, score]) => (
            <div className="module-row" key={module}>
              <div className="module-meta">
                <strong>{moduleLabels[module]}</strong>
                <span>{score}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${score}%`, background: moduleAccent[module] }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel task-panel">
        <div className="section-heading">
          <div>
            <p className="eyebrow">今日路径</p>
            <h2>按薄弱点安排练习</h2>
          </div>
        </div>
        <div className="task-list">
          {weakModules.slice(0, 3).map((module, index) => (
            <div className="task-item" key={module}>
              <span>{index + 1}</span>
              <div>
                <strong>{moduleLabels[module]}专项</strong>
                <p>完成 2 道题，查看 AI 错因讲解，再做 1 道变式巩固。</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function MetricCard({ detail, icon: Icon, label, value }) {
  return (
    <article className="metric-card">
      <Icon size={20} />
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

function Diagnostic({ answers, diagnosticPercent, handleSubmitDiagnostic, setAnswers, submitted }) {
  return (
    <section className="panel full-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">诊断测评</p>
          <h2>用 6 道样例题定位薄弱模块</h2>
        </div>
        <span>{diagnosticPercent}% 完成</span>
      </div>
      <div className="question-stack">
        {questions.map((question) => (
          <QuestionCard
            answer={answers[question.id]}
            key={question.id}
            onAnswer={(option) => setAnswers((current) => ({ ...current, [question.id]: option }))}
            question={question}
            showFeedback={submitted}
          />
        ))}
      </div>
      <div className="sticky-submit">
        <p>{submitted ? '能力画像已生成，可以进入推荐练习。' : '完成所有题目后提交，系统将更新学习路径。'}</p>
        <button
          className="primary-action"
          disabled={Object.keys(answers).length < questions.length}
          onClick={handleSubmitDiagnostic}
          type="button"
        >
          {submitted ? '重新生成画像' : '提交诊断'}
        </button>
      </div>
    </section>
  );
}

function Practice({ handlePracticeAnswer, practiceAnswers, recommendedQuestions, submitted, weakModules }) {
  return (
    <section className="panel full-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">个性化练习</p>
          <h2>{submitted ? `优先补强：${weakModules.slice(0, 2).map((module) => moduleLabels[module]).join('、')}` : '先完成诊断以获得更准推荐'}</h2>
        </div>
      </div>
      <div className="practice-layout">
        <div className="question-stack">
          {recommendedQuestions.map((question) => (
            <QuestionCard
              answer={practiceAnswers[question.id]}
              key={question.id}
              onAnswer={(option) => handlePracticeAnswer(question, option)}
              question={question}
              showFeedback={Boolean(practiceAnswers[question.id])}
            />
          ))}
        </div>
        <aside className="ai-panel">
          <div className="ai-panel-header">
            <BrainCircuit size={20} />
            <div>
              <p className="eyebrow">AI 讲解</p>
              <h3>即时错因与下一步</h3>
            </div>
          </div>
          {recommendedQuestions.map((question) => {
            const selected = practiceAnswers[question.id];
            if (!selected) return null;
            const feedback = aiFeedback[question.id];
            return (
              <article className="feedback-card" key={question.id}>
                <strong>{question.title}</strong>
                <p><b>错因定位：</b>{selected === question.answer ? '本题正确，建议复述解题依据巩固迁移。' : feedback.misconception}</p>
                <p><b>解题思路：</b>{feedback.reasoning}</p>
                <p><b>变式建议：</b>{feedback.nextStep}</p>
              </article>
            );
          })}
          {!Object.keys(practiceAnswers).length && <p className="muted">完成任意推荐题后，这里会显示模拟大模型讲解。</p>}
        </aside>
      </div>
    </section>
  );
}

function Notebook({ questions }) {
  return (
    <section className="panel full-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">错题本</p>
          <h2>按题型、知识点和错误原因复盘</h2>
        </div>
        <span>{questions.length} 道错题</span>
      </div>
      {questions.length === 0 ? (
        <div className="empty-state">
          <NotebookText size={36} />
          <h3>还没有错题记录</h3>
          <p>完成诊断或推荐练习后，答错的题会自动归入这里。</p>
        </div>
      ) : (
        <div className="notebook-grid">
          {questions.map((question) => (
            <article className="mistake-card" key={question.id}>
              <span style={{ color: moduleAccent[question.module] }}>{moduleLabels[question.module]}</span>
              <h3>{question.title}</h3>
              <p>{aiFeedback[question.id].misconception}</p>
              <div className="tag-row">
                {question.tags.map((tag) => <small key={tag}>{tag}</small>)}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function QuestionCard({ answer, onAnswer, question, showFeedback }) {
  const isCorrect = answer === question.answer;

  return (
    <article className="question-card">
      <div className="question-topline">
        <span>{moduleLabels[question.module]}</span>
        <small>{question.difficulty}</small>
      </div>
      <h3>{question.title}</h3>
      <p className="stem">{question.stem}</p>
      <div className="option-grid">
        {question.options.map((option) => (
          <button
            className={[
              'option-button',
              answer === option.key ? 'selected' : '',
              showFeedback && option.key === question.answer ? 'correct' : '',
              showFeedback && answer === option.key && answer !== question.answer ? 'wrong' : '',
            ].join(' ')}
            key={option.key}
            onClick={() => onAnswer(option.key)}
            type="button"
          >
            <b>{option.key}</b>
            <span>{option.text}</span>
          </button>
        ))}
      </div>
      {showFeedback && (
        <div className={isCorrect ? 'inline-feedback correct-text' : 'inline-feedback wrong-text'}>
          {isCorrect ? '回答正确：' : '需要复盘：'}
          {question.explanation}
        </div>
      )}
    </article>
  );
}

createRoot(document.getElementById('root')).render(<App />);
