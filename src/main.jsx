import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  CalendarCheck2,
  CheckCircle2,
  ClipboardList,
  Flame,
  GraduationCap,
  LineChart,
  Map,
  NotebookText,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
} from 'lucide-react';
import './styles.css';
import { aiFeedback, dailyTasks, knowledgeMap, moduleInsights, questions, studentProfile } from './sampleData';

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

const riskTone = {
  高风险: 'risk-high',
  中风险: 'risk-mid',
  低风险: 'risk-low',
};

const stageOrder = ['基础诊断', '专项突破', '变式巩固'];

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

function getWrongQuestions(answerMap) {
  return questions.filter((question) => answerMap[question.id] && answerMap[question.id] !== question.answer);
}

function buildKnowledgeProfile(moduleScores, answerMap, submitted) {
  return knowledgeMap
    .map((item) => {
      const relatedQuestions = questions.filter((question) => question.skill === item.skill || question.module === item.module);
      const answered = relatedQuestions.filter((question) => answerMap[question.id]);
      const correct = answered.filter((question) => answerMap[question.id] === question.answer);
      const diagnosticMastery = answered.length ? Math.round((correct.length / answered.length) * 100) : null;

      return {
        ...item,
        mastery: submitted && diagnosticMastery !== null
          ? Math.round((diagnosticMastery + moduleScores[item.module]) / 2)
          : item.mastery,
      };
    })
    .sort((a, b) => a.mastery - b.mastery);
}

function groupByStage(items) {
  return stageOrder.map((stage) => ({
    stage,
    items: items.filter((question) => question.trainingStage === stage),
  }));
}

function App() {
  const [activeView, setActiveView] = useState('dashboard');
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [practiceAnswers, setPracticeAnswers] = useState({});
  const [reviewedQuestions, setReviewedQuestions] = useState([]);

  const moduleScores = useMemo(() => (submitted ? scoreByModule(answers) : studentProfile.moduleScores), [answers, submitted]);
  const weakModules = useMemo(() => getWeakModules(moduleScores), [moduleScores]);
  const knowledgeProfile = useMemo(
    () => buildKnowledgeProfile(moduleScores, answers, submitted),
    [answers, moduleScores, submitted],
  );
  const recommendedQuestions = useMemo(() => {
    const weakSet = new Set(weakModules.slice(0, 3));
    return questions.filter((question) => weakSet.has(question.module));
  }, [weakModules]);
  const stagedPractice = useMemo(() => groupByStage(recommendedQuestions), [recommendedQuestions]);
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
  const todayProgress = Math.min(100, Math.round((studentProfile.todayMinutes / studentProfile.plannedMinutes) * 100));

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
    ['dashboard', '工作台', LineChart],
    ['diagnostic', '诊断画像', ClipboardList],
    ['practice', '三段训练', BookOpenCheck],
    ['notebook', '错题复盘', NotebookText],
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
          <span>AI 建议为静态模拟，用于展示提分闭环；正式上线需接入真实模型与授权题库。</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">高考英语 · 知识点画像驱动</p>
            <h1>{studentProfile.name} 的学习工作台</h1>
          </div>
          <div className="topbar-actions">
            <div className="target-pill">
              <Target size={18} />
              目标 {studentProfile.targetScore} 分
            </div>
            <div className="target-pill soft">
              <TrendingUp size={18} />
              差距 {studentProfile.gapToTarget} 分
            </div>
          </div>
        </header>

        {activeView === 'dashboard' && (
          <Dashboard
            diagnosticPercent={diagnosticPercent}
            knowledgeProfile={knowledgeProfile}
            moduleScores={moduleScores}
            overallScore={overallScore}
            setActiveView={setActiveView}
            submitted={submitted}
            todayProgress={todayProgress}
            weakModules={weakModules}
          />
        )}

        {activeView === 'diagnostic' && (
          <Diagnostic
            answers={answers}
            diagnosticPercent={diagnosticPercent}
            handleSubmitDiagnostic={handleSubmitDiagnostic}
            knowledgeProfile={knowledgeProfile}
            moduleScores={moduleScores}
            setAnswers={setAnswers}
            submitted={submitted}
          />
        )}

        {activeView === 'practice' && (
          <Practice
            handlePracticeAnswer={handlePracticeAnswer}
            practiceAnswers={practiceAnswers}
            stagedPractice={stagedPractice}
            submitted={submitted}
            weakModules={weakModules}
          />
        )}

        {activeView === 'notebook' && <Notebook questions={wrongQuestions} />}
      </section>
    </main>
  );
}

function Dashboard({ diagnosticPercent, knowledgeProfile, moduleScores, overallScore, setActiveView, submitted, todayProgress, weakModules }) {
  const primaryWeakModule = weakModules[0];
  const topRisk = knowledgeProfile[0];

  return (
    <div className="view-grid">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">今日主线</p>
          <h2>{submitted ? `${topRisk.skill} 是当前最高风险点` : '先用短测评生成今日提分路径'}</h2>
          <p>
            {submitted
              ? `${moduleLabels[topRisk.module]}掌握度偏低，建议按“基础诊断 - 专项突破 - 变式巩固”完成今天的训练。`
              : studentProfile.stageGoal}
          </p>
          <div className="hero-actions">
            <button className="primary-action" onClick={() => setActiveView(submitted ? 'practice' : 'diagnostic')} type="button">
              {submitted ? '进入三段训练' : '开始诊断'}
              <ArrowRight size={16} />
            </button>
            <button className="secondary-action" onClick={() => setActiveView('notebook')} type="button">
              查看错题复盘
            </button>
          </div>
        </div>
        <div className="hero-score">
          <span>综合掌握</span>
          <strong>{overallScore}%</strong>
          <p>今日已学 {studentProfile.todayMinutes}/{studentProfile.plannedMinutes} 分钟</p>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${todayProgress}%` }} />
          </div>
        </div>
      </section>

      <section className="stats-row">
        <MetricCard label="目标差距" value={`${studentProfile.gapToTarget} 分`} detail="按当前节奏预计 3 周缩小" icon={Target} />
        <MetricCard label="连续学习" value={`${studentProfile.streakDays} 天`} detail="今晚完成回炉可保持" icon={Flame} />
        <MetricCard label="诊断进度" value={`${diagnosticPercent}%`} detail="提交后生成知识点画像" icon={ClipboardList} />
        <MetricCard label="今日任务" value={`${dailyTasks.length} 项`} detail="覆盖诊断、突破、巩固、回炉" icon={CalendarCheck2} />
      </section>

      <section className="dashboard-grid">
        <Panel title="今日提分路径" eyebrow="Learning Path" badge={submitted ? '已按诊断排序' : '初始推荐'}>
          <div className="task-list">
            {dailyTasks.map((task, index) => (
              <div className="task-item rich" key={task.id}>
                <span>{index + 1}</span>
                <div>
                  <div className="task-title-line">
                    <strong>{task.title}</strong>
                    <small>{task.minutes} 分钟</small>
                  </div>
                  <p>{task.focus}</p>
                  <div className="tag-row">
                    <small>{task.stage}</small>
                    <small>{task.status}</small>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="知识点风险地图" eyebrow="Risk Map" badge={topRisk.riskLevel}>
          <KnowledgeMap items={knowledgeProfile} />
        </Panel>
      </section>

      <Panel title="模块掌握情况" eyebrow="Ability Profile" badge={submitted ? '诊断已更新' : '初始画像'}>
        <div className="module-grid">
          {Object.entries(moduleScores).map(([module, score]) => (
            <div className="module-card" key={module}>
              <div className="module-meta">
                <strong>{moduleLabels[module]}</strong>
                <span>{score}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${score}%`, background: moduleAccent[module] }} />
              </div>
              <p>{moduleInsights[module].summary}</p>
              <small>{moduleInsights[module].action}</small>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Diagnostic({ answers, diagnosticPercent, handleSubmitDiagnostic, knowledgeProfile, moduleScores, setAnswers, submitted }) {
  return (
    <section className="view-grid">
      <Panel title="诊断测评" eyebrow="Diagnostic" badge={`${diagnosticPercent}% 完成`}>
        <div className="diagnostic-summary">
          <div>
            <strong>{submitted ? '已生成知识点画像' : '完成 6 道样例题后生成画像'}</strong>
            <p>
              {submitted
                ? '系统已结合答题结果与初始能力数据，重新排序薄弱知识点，并生成后续训练建议。'
                : '测评覆盖阅读推理、完形语境、语法结构和写作语体，用于演示诊断驱动的推荐逻辑。'}
            </p>
          </div>
          <button
            className="primary-action"
            disabled={Object.keys(answers).length < questions.length}
            onClick={handleSubmitDiagnostic}
            type="button"
          >
            {submitted ? '重新生成画像' : '提交诊断'}
          </button>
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
      </Panel>

      <div className="dashboard-grid">
        <Panel title="诊断画像" eyebrow="Knowledge Profile" badge={submitted ? '已更新' : '待提交'}>
          <KnowledgeMap items={knowledgeProfile} />
        </Panel>
        <Panel title="推荐原因" eyebrow="Why These Tasks" badge="AI 模拟">
          <div className="insight-list">
            {knowledgeProfile.slice(0, 3).map((item) => (
              <article className="insight-card" key={item.id}>
                <div className="task-title-line">
                  <strong>{item.skill}</strong>
                  <RiskBadge risk={item.riskLevel} />
                </div>
                <p>{item.suggestion}</p>
                <small>{moduleLabels[item.module]} · {item.mistakeType} · 当前 {item.mastery}%</small>
              </article>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="模块测评结果" eyebrow="Module Scores" badge={submitted ? '诊断分布' : '初始分布'}>
        <div className="module-grid compact">
          {Object.entries(moduleScores).map(([module, score]) => (
            <div className="module-card" key={module}>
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
      </Panel>
    </section>
  );
}

function Practice({ handlePracticeAnswer, practiceAnswers, stagedPractice, submitted, weakModules }) {
  const answeredQuestions = Object.keys(practiceAnswers);

  return (
    <section className="panel full-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">三段式训练</p>
          <h2>{submitted ? `优先补强：${weakModules.slice(0, 3).map((module) => moduleLabels[module]).join('、')}` : '先完成诊断以获得更准推荐'}</h2>
        </div>
        <span>{answeredQuestions.length} 道已作答</span>
      </div>
      <div className="practice-layout">
        <div className="stage-stack">
          {stagedPractice.map(({ stage, items }) => (
            <section className="stage-section" key={stage}>
              <div className="stage-heading">
                <span>{stage}</span>
                <small>{items.length} 道题</small>
              </div>
              <div className="question-stack">
                {items.map((question) => (
                  <QuestionCard
                    answer={practiceAnswers[question.id]}
                    key={question.id}
                    onAnswer={(option) => handlePracticeAnswer(question, option)}
                    question={question}
                    showFeedback={Boolean(practiceAnswers[question.id])}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
        <AiCoachPanel practiceAnswers={practiceAnswers} stagedPractice={stagedPractice} />
      </div>
    </section>
  );
}

function Notebook({ questions: wrongQuestions }) {
  const grouped = wrongQuestions.reduce((acc, question) => {
    const key = question.commonMistake;
    if (!acc[key]) acc[key] = [];
    acc[key].push(question);
    return acc;
  }, {});
  const highRiskCount = wrongQuestions.filter((question) => question.riskLevel === '高风险').length;

  return (
    <section className="view-grid">
      <Panel title="错题复盘" eyebrow="Mistake Review" badge={`${wrongQuestions.length} 道错题`}>
        {wrongQuestions.length === 0 ? (
          <div className="empty-state">
            <NotebookText size={36} />
            <h3>还没有错题记录</h3>
            <p>完成诊断或推荐练习后，答错的题会按错因自动归入这里。</p>
          </div>
        ) : (
          <>
            <div className="review-summary">
              <MetricCard label="高风险错题" value={`${highRiskCount} 道`} detail="优先进入今晚回炉" icon={Flame} />
              <MetricCard label="错因类型" value={`${Object.keys(grouped).length} 类`} detail="按错误原因聚合复盘" icon={Map} />
              <MetricCard label="建议回炉" value="24h" detail="明天同一时间再测" icon={Timer} />
            </div>
            <div className="mistake-groups">
              {Object.entries(grouped).map(([reason, items]) => (
                <section className="mistake-group" key={reason}>
                  <div className="stage-heading">
                    <span>{reason}</span>
                    <small>{items.length} 道</small>
                  </div>
                  <div className="notebook-grid">
                    {items.map((question) => (
                      <article className="mistake-card" key={question.id}>
                        <div className="task-title-line">
                          <span style={{ color: moduleAccent[question.module] }}>{moduleLabels[question.module]}</span>
                          <RiskBadge risk={question.riskLevel} />
                        </div>
                        <h3>{question.title}</h3>
                        <p>{aiFeedback[question.id].misconception}</p>
                        <div className="tag-row">
                          <small>{question.skill}</small>
                          <small>{question.trainingStage}</small>
                          <small>建议今晚回炉</small>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
      </Panel>
    </section>
  );
}

function AiCoachPanel({ practiceAnswers, stagedPractice }) {
  const practicedQuestions = stagedPractice.flatMap(({ items }) => items).filter((question) => practiceAnswers[question.id]);

  return (
    <aside className="ai-panel">
      <div className="ai-panel-header">
        <BrainCircuit size={20} />
        <div>
          <p className="eyebrow">AI 讲解</p>
          <h3>错因、路径与下一步</h3>
        </div>
      </div>
      {practicedQuestions.map((question) => {
        const selected = practiceAnswers[question.id];
        const feedback = aiFeedback[question.id];
        return (
          <article className="feedback-card" key={question.id}>
            <div className="task-title-line">
              <strong>{question.title}</strong>
              <RiskBadge risk={question.riskLevel} />
            </div>
            <p><b>错因定位：</b>{selected === question.answer ? '本题正确，建议复述解题依据巩固迁移。' : feedback.misconception}</p>
            <p><b>解题路径：</b>{feedback.reasoning}</p>
            <p><b>同类提醒：</b>{feedback.similarReminder}</p>
            <p><b>下一步：</b>{feedback.nextStep}</p>
          </article>
        );
      })}
      {!practicedQuestions.length && (
        <div className="coach-empty">
          <Sparkles size={24} />
          <p>完成任意训练题后，这里会显示更具体的模拟大模型讲解。</p>
        </div>
      )}
    </aside>
  );
}

function QuestionCard({ answer, onAnswer, question, showFeedback }) {
  const isCorrect = answer === question.answer;

  return (
    <article className="question-card">
      <div className="question-topline">
        <span>{moduleLabels[question.module]}</span>
        <small>{question.trainingStage}</small>
        <RiskBadge risk={question.riskLevel} />
      </div>
      <div className="question-title-line">
        <h3>{question.title}</h3>
        <span>{question.estimatedMinutes} 分钟</span>
      </div>
      <p className="stem">{question.stem}</p>
      <div className="ability-strip">
        <small>{question.skill}</small>
        <small>{question.ability}</small>
        <small>{question.difficulty}</small>
      </div>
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
          <strong>{isCorrect ? '回答正确' : '需要复盘'}</strong>
          <p>{question.explanation}</p>
          {!isCorrect && <p>常见错因：{question.commonMistake}</p>}
        </div>
      )}
    </article>
  );
}

function KnowledgeMap({ items }) {
  return (
    <div className="knowledge-list">
      {items.map((item) => (
        <article className="knowledge-card" key={item.id}>
          <div className="task-title-line">
            <strong>{item.skill}</strong>
            <RiskBadge risk={item.riskLevel} />
          </div>
          <div className="module-meta">
            <span>{moduleLabels[item.module]} · {item.mistakeType}</span>
            <b>{item.mastery}%</b>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${item.mastery}%`, background: moduleAccent[item.module] }} />
          </div>
          <p>{item.suggestion}</p>
        </article>
      ))}
    </div>
  );
}

function Panel({ badge, children, eyebrow, title }) {
  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        {badge && <span>{badge}</span>}
      </div>
      {children}
    </section>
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

function RiskBadge({ risk }) {
  return <small className={`risk-badge ${riskTone[risk] || 'risk-low'}`}>{risk}</small>;
}

createRoot(document.getElementById('root')).render(<App />);
