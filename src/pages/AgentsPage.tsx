import { Link } from 'react-router-dom'
import { AgentClients } from '../components/agents/AgentClients'
import { AgentScene } from '../components/agents/AgentScene'
import { AppSection } from '../components/agents/AppSection'
import { CallTrace } from '../components/agents/CallTrace'
import { CopyLine } from '../components/CopyLine'
import { useClip } from '../components/landing/LoopVideo'
import { MCP_URL } from '../lib/agent/clients'
import '../components/agents/agents.css'

const ROUND = '/problem/ai-ride-fares?agent=own'

/** What it can do in a round, and where that ends. */
const REACH: readonly (readonly [string, string])[] = [
  ['Read', 'The files of the round, and its README.'],
  ['Write', 'One file at a time. Each change waits for your yes.'],
  ['Run', 'pytest and python, in your browser.'],
  ['Nothing else', 'No key and no account. Close the tab and its code stops working.'],
]

const ASK = ['Give me a pull request to review', 'How does Rippling interview interns?', 'Find me a 30 minute practice round']

/** The card in a chat, as it looks there after a wrong call. */
function CardPicture() {
  const { poster } = useClip('chat-card')
  return (
    <img
      src={poster}
      width={1432}
      height={2332}
      loading="lazy"
      className="ag-card"
      alt="A pull request in a chat window. It was merged, and the card shows the line at fault, the fix, and a terminal with what the code gives and what it should give."
    />
  )
}

/** `/agents`: bring an agent, the queue in a chat, or a model on the same computer. */
export default function AgentsPage() {
  return (
    <div className="ag-page">
      <header className="ag-head animate-fade-up">
        <h1>
          Your own agent, <span>judged by you.</span>
        </h1>
        <p>Claude Code, Codex or Cursor joins an interview round here and works from your computer. You answer every edit, and the hidden tests say who was right.</p>
        <div>
          <Link to={ROUND} className="btn-brand press">
            Open a round
          </Link>
          <a href="#setup" className="btn-outline press">
            Set it up
          </a>
        </div>
      </header>
      <AgentScene />
      <p className="ag-note">An example, with the real test results of both edits.</p>

      <section id="setup" className="ag-section">
        <div>
          <h2>One line, once.</h2>
          <ol className="ag-steps">
            <li>
              <h3>Tell your agent where Arena is</h3>
              <AgentClients large />
            </li>
            <li>
              <h3>Open a round</h3>
              <p>
                <Link to={ROUND}>Ride Fares</Link> is a good first one. The agent panel shows you a code.
              </p>
            </li>
            <li>
              <h3>Say it to your agent</h3>
              <p>“Join my Arena round with the code on the screen.” From there you lead and it works.</p>
            </li>
          </ol>
        </div>
        <dl className="ag-reach">
          {REACH.map(([what, how]) => (
            <div key={what}>
              <dt>{what}</dt>
              <dd>{how}</dd>
            </div>
          ))}
        </dl>
      </section>

      <AppSection round={ROUND} />

      <section className="ag-section ag-chat">
        <div>
          <h2>The merge queue, inside your chat.</h2>
          <p className="ag-lede">Give Claude or ChatGPT this address as a connector, and a pull request opens in the conversation. Merge it or send it back, then see the proof.</p>
          <CopyLine text={MCP_URL} label="the address" large />
          <ul className="ag-ask" aria-label="Things to ask it">
            {ASK.map((words) => (
              <li key={words}>{words}</li>
            ))}
          </ul>
          <p className="ag-more">
            Or play it <Link to="/queue">here</Link>.
          </p>
        </div>
        <CardPicture />
      </section>

      <section className="ag-section ag-local">
        <div>
          <h2>Or a model on your own computer.</h2>
          <p className="ag-lede">
            Ollama, LM Studio and llama.cpp are found by themselves. With none of them, your browser downloads a model once and runs it on your graphics card. No key, and what you ask it stays with you.
          </p>
          <p className="ag-lede">
            A small model cannot use a debugger, so Arena runs the failing test and shows it every call the test made. It is wrong more often than a big one, which makes it good practice.
          </p>
          <Link to="/problem/ai-ride-fares" className="btn-outline press">
            Try one in a round
          </Link>
        </div>
        <CallTrace />
      </section>
    </div>
  )
}
