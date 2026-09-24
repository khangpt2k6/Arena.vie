import { Link, useParams } from 'react-router-dom'
import { isSupabaseConfigured } from '../lib/supabase'
import { codeFrom } from '../lib/room/invite'
import { CritterGif } from '../components/CritterGif'
import { JoinForm } from '../components/lobby/JoinForm'
import { ScreenIcon } from '../components/lobby/icons'

/**
 * Where an invite link lands: one card, the code already in it, the name field
 * waiting.
 *
 * Somebody on this page has one job and is about to be interviewed, so it
 * carries none of the lobby: no host panel, no history. The code stays
 * editable in case a chat client mangled the link on the way.
 */
export function InterviewJoinPage() {
  const { code: fromLink = '' } = useParams()
  const code = codeFrom(fromLink) ?? ''

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-[460px] px-4 py-10">
        <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-ink">You're invited</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">Supabase isn't configured.</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[468px] px-4 pb-16 pt-6 sm:pt-12">
      <section aria-labelledby="invite-title" className="animate-fade-up relative isolate">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(65%_55%_at_50%_18%,color-mix(in_srgb,var(--color-brand)_24%,transparent),transparent_72%)] blur-2xl"
        />
        <div className="relative overflow-hidden rounded-[22px] border border-line bg-surface shadow-float">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(70%_100%_at_50%_0%,var(--color-brand-soft),transparent_75%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-10 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--color-aurora-1),var(--color-aurora-3),transparent)] opacity-80"
          />

          <div className="relative px-5 pb-6 pt-5 sm:px-8 sm:pb-8 sm:pt-7">
            <div className="flex flex-col items-center text-center">
              <CritterGif name="penguin-wave" alt="" width={112} />
              <h1
                id="invite-title"
                className="mt-2 text-[24px] font-extrabold leading-8 tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9"
              >
                You're invited
              </h1>
              <p className="mt-1 text-[14px] leading-6 text-muted">Add your name and join. No account needed.</p>
            </div>

            <JoinForm
              className="mt-6"
              initialCode={code}
              focus={code ? 'name' : 'code'}
              warmOnMount
              footnote={
                <>
                  <ScreenIcon />
                  The room asks for fullscreen and screen sharing.
                </>
              }
            />
          </div>
        </div>
      </section>

      <p className="mt-6 text-center text-[13px] text-muted">
        <Link to="/interview" className="font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          Back to the lobby
        </Link>
      </p>
    </div>
  )
}
