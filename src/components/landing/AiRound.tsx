import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AgentDemo } from './AgentDemo'
import { AssessmentDeck } from './AssessmentDeck'
import { reveal } from './motion'

const STEPS: { title: string; body: ReactNode }[] = [
  {
    title: 'Open an unfamiliar repository',
    body: 'A README, a file tree and pytest running in your browser.',
  },
  {
    title: 'Chat or agent mode',
    body: (
      <>
        Every file the agent writes is a diff you accept or reject. You can{' '}
        <Link to="/agents" className="l-link">
          bring your own agent
        </Link>
        .
      </>
    ),
  },
  {
    title: 'Review your scorecard',
    body: 'Five dimensions scored 1 to 4, anchored on hidden tests.',
  },
]

/**
 * How the AI-assisted round works: the three moves a candidate makes beside
 * the product playing one back (AgentDemo), and the rounds to try it on
 * (AssessmentDeck).
 * Every claim is something CodebasePage, AgentPanel and ScorecardPanel do.
 *
 * The demo is the one picture here: nothing is stacked on it or behind it.
 */
export function AiRound() {
  return (
    <section id="ai-round" aria-labelledby="ai-round-title" className="l-section">
      <div className="l-wrap">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div ref={reveal} data-reveal>
            <h2 id="ai-round-title" className="l-h2">
              Practice the <span className="whitespace-nowrap">AI-assisted</span> coding assessment
            </h2>
            <p className="l-lede">
              Interviewers assess how you direct the assistant, what you accept, and whether you verify the result.
            </p>

            <ol className="l-steplist">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true" className="l-stepnum">
                    0{index + 1}
                  </span>
                  <span>
                    <span className="l-step-title">{step.title}</span>
                    <span className="l-step-body">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div ref={reveal} data-reveal className="l-showcase [--i:1]">
            <div className="l-tilt">
              <AgentDemo />
            </div>
          </div>
        </div>

        <div className="l-deck-box mt-16 sm:mt-24">
          <h3 ref={reveal} data-reveal className="l-h3 l-h3-lg">
            Choose an assessment
          </h3>
          <AssessmentDeck />
          <p className="l-fineprint mt-6">
            Practice rounds based on public reports. Not affiliated with these companies.
          </p>
        </div>
      </div>
    </section>
  )
}
