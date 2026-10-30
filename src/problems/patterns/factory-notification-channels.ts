import type { Problem, TestCase } from '../types'
import referencePython from './factory-notification-channels.reference.py?raw'
import runnerPython from './factory-notification-channels.runner.py?raw'
import starterPython from './factory-notification-channels.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a notification factory that builds channel objects by kind. A new
kind is added by registering a builder, without editing the factory.</p>

<p>The tests define their own channel class. It does not inherit from
anything in the starter:</p>

<pre><code>class WebhookNotification:
    def __init__(self, url)
    def send(self, recipient, message) -&gt; str   # returns "webhook {url} -&gt; {recipient}: {message}"</code></pre>

<p>The tests register it with their own builder, for example
<code>factory.register("hook", lambda cfg: WebhookNotification(cfg.get("url", "https://example.com/hook")))</code>.</p>

<p>Implement the following classes and function:</p>

<pre><code>class EmailNotification:
    def __init__(self, sender="no-reply")
    def send(self, recipient, message) -&gt; str


class SmsNotification:
    def __init__(self, max_length=20)
    def send(self, recipient, message) -&gt; str


class PushNotification:
    def __init__(self, priority="normal")
    def send(self, recipient, message) -&gt; str


class NotificationFactory:
    def __init__(self)
    def register(self, kind, builder) -&gt; None
    def unregister(self, kind) -&gt; None
    def kinds(self) -&gt; list[str]
    def create(self, kind, config=None) -&gt; object
    def send(self, kind, recipient, message, config=None) -&gt; str


def default_factory() -&gt; NotificationFactory</code></pre>

<h3>Channels</h3>
<p>A channel is any object with a method <code>send(recipient, message)</code>
that returns one string. <code>send</code> prints nothing.</p>
<ul>
  <li><code>EmailNotification.send</code> returns <code>"email {sender} -&gt; {recipient}: {message}"</code>.</li>
  <li><code>SmsNotification.send</code> returns <code>"sms -&gt; {recipient}: {body}"</code>. If <code>len(message) &lt;= max_length</code>, <code>body</code> is the message. Otherwise <code>body</code> is the first <code>max_length - 3</code> characters of the message followed by <code>"..."</code>.</li>
  <li><code>PushNotification.send</code> returns <code>"push[{priority}] -&gt; {recipient}: {message}"</code>.</li>
</ul>

<h3>Builders and config</h3>
<ul>
  <li>A builder is a callable that takes exactly one argument, a config dict, and returns a new channel object.</li>
  <li>A config dict maps constructor argument names to values, for example <code>{"sender": "bot@example.com"}</code>.</li>
  <li>A key that is missing from the config means the constructor default is used.</li>
  <li>Every config value the tests pass is a string. <code>{"max_length": "30"}</code> holds the string <code>"30"</code>, not the int <code>30</code>.</li>
</ul>

<h3>Extensibility</h3>
<ul>
  <li><code>NotificationFactory</code> must not name any channel class. It only stores builders and calls them.</li>
  <li>The tests register <code>WebhookNotification</code> under a new kind, and in one case over the existing kind <code>"email"</code>. Both must work through <code>kinds</code>, <code>create</code> and <code>send</code>.</li>
</ul>

<h3>NotificationFactory.register(kind, builder)</h3>
<p>Store <code>builder</code> under <code>kind</code>.</p>
<p>Requirements:</p>
<ul>
  <li>A new kind is added at the end of the registration order.</li>
  <li>Registering a kind that already exists replaces its builder. The kind keeps its original position in the registration order.</li>
</ul>

<h3>NotificationFactory.unregister(kind)</h3>
<p>Remove <code>kind</code> and its builder.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>kind</code> is not registered, do nothing. Do not raise.</li>
  <li>Return <code>None</code>.</li>
</ul>

<h3>NotificationFactory.kinds()</h3>
<p>Return the registered kinds as a list, in registration order.</p>

<h3>NotificationFactory.create(kind, config=None)</h3>
<p>Return a new channel object built by the builder registered for
<code>kind</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Call the builder with a config dict and return what it returns.</li>
  <li>If <code>config</code> is omitted or <code>None</code>, pass <code>{}</code>.</li>
  <li>Every call builds a new object. Two calls never return the same object, so do not cache created objects.</li>
  <li>If <code>kind</code> is not registered, raise <code>KeyError</code>.</li>
</ul>

<h3>NotificationFactory.send(kind, recipient, message, config=None)</h3>
<p>Return the string produced by sending <code>message</code> to
<code>recipient</code> through a new channel of <code>kind</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Create one channel with <code>create(kind, config)</code> and return its <code>send(recipient, message)</code>.</li>
  <li>If <code>kind</code> is not registered, raise <code>KeyError</code>.</li>
</ul>

<h3>default_factory()</h3>
<p>Return a new <code>NotificationFactory</code> with three kinds registered,
in this order:</p>
<ul>
  <li><code>"email"</code> builds <code>EmailNotification</code> with <code>sender</code> from the config, default <code>"no-reply"</code>.</li>
  <li><code>"sms"</code> builds <code>SmsNotification</code> with <code>max_length</code> from the config converted with <code>int()</code>, default <code>20</code>.</li>
  <li><code>"push"</code> builds <code>PushNotification</code> with <code>priority</code> from the config, default <code>"normal"</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>kind</code> and <code>recipient</code> are non-empty strings with no spaces.</li>
  <li><code>message</code> is a string.</li>
  <li>Config keys are constructor argument names of the kind being built.</li>
  <li><code>max_length</code> is at least <code>4</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The string returned by every <code>send</code></li>
  <li>The list returned by <code>kinds</code></li>
  <li>That two <code>create</code> calls for the same kind return two different objects</li>
  <li>That an unregistered kind raises <code>KeyError</code> from <code>send</code></li>
</ol>
<p>Config values arrive as strings. Comparing a message length with
<code>"30"</code> raises <code>TypeError</code>, so the sms builder must
convert <code>max_length</code> with <code>int()</code>.</p>

<h3>Example</h3>
<pre><code>factory = default_factory()
factory.kinds()
# ["email", "sms", "push"]

factory.register("hook", lambda cfg: WebhookNotification(cfg.get("url", "https://example.com/hook")))
factory.send("hook", "oncall-team", "deploy finished", {})
# "webhook https://example.com/hook -&gt; oncall-team: deploy finished"

factory.create("hook", {}) is not factory.create("hook", {})
# True

factory.unregister("sms")
# None, "sms" is no longer registered</code></pre>
`

export const factoryNotificationChannels: Problem = {
  slug: 'factory-notification-channels',
  title: 'Factory: Notification Channels',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'pattern',
  group: 'interfaces',
  topics: ['Factory', 'Registry', 'Configuration'],
  oopFocus: [
    'Centralize object creation',
    'Extend by registration rather than by editing',
    'Keep configuration out of the consuming class',
  ],
  summary:
    'Build a factory with a registry of notification channels. Adding a channel must not touch the factory.',
  description,
  levels: [],
  hints: [
    'Store builders, not classes. That way a kind with unusual construction arguments stays self-contained inside its own builder.',
    'Copy the config dict inside create before passing it along, so the caller cannot mutate your internal state.',
    'Do not cache created objects. The spec requires a fresh object from every create call.',
    'The sms rule is cut to max_length minus 3 then append three dots, and only when the message is longer than max_length.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the set of channels fixed?</strong> No. New channels arrive, and adding one must not edit the factory.</li>
  <li><strong>Does create return a fresh object or a shared one?</strong> Fresh, every time. Ask, because a shared instance is a legitimate design and a completely different one.</li>
  <li><strong>Can a kind be replaced?</strong> Yes. Registering over an existing kind wins, which is what makes testing and feature flags possible.</li>
  <li><strong>What does the builder receive?</strong> One config dict, always, even when empty. A uniform builder signature is the point of the registry.</li>
  <li><strong>Unknown kind: raise or return None?</strong> It raises KeyError here. Say which you would pick and why.</li>
  <li><strong>Is registration order observable?</strong> Yes, kinds returns it, so the registry has to be an ordered mapping.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Creation logic that would otherwise be a growing if else over a string is <strong>Factory</strong>, and the registry variant is the one that scales.</li>
  <li>A classic factory method still names every class it can build, so a new channel edits it. A registry of builders moves that knowledge out of the factory and into the caller who registers.</li>
  <li>The builder is a small closure rather than a class, which is Python doing what an abstract factory subclass would do elsewhere.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Notification (contract)</td><td>nothing</td><td>send(recipient, message)</td></tr>
  <tr><td>EmailNotification</td><td>a sender address</td><td>how do I format an email</td></tr>
  <tr><td>SmsNotification</td><td>a maximum length</td><td>how do I truncate and format an sms</td></tr>
  <tr><td>PushNotification</td><td>a priority</td><td>how do I format a push</td></tr>
  <tr><td>NotificationFactory</td><td>a kind to builder registry</td><td>which kinds exist, build me one</td></tr>
  <tr><td>default_factory</td><td>nothing</td><td>what does a stock configuration look like</td></tr>
</table>
<p>The factory holds builders, never classes. That single choice is why the judge can register something you have never seen, including over the top of a built in kind.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the send contract, then the three channels, each ignorant of the others.</li>
  <li>Decide what a builder is. Fixing it as one callable taking one config dict is the decision that makes the registry uniform.</li>
  <li>Make the registry a dict, which in Python is insertion ordered and gives you kinds for free.</li>
  <li>Write create as a lookup plus a call, with a defensive copy of the config so a builder cannot mutate the caller.</li>
  <li>Express send in terms of create, so there is exactly one construction site.</li>
  <li>Put the defaults in default_factory, not in the factory class, so the factory has no built in knowledge at all.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def create(self, kind, config=None):
    if kind not in self._builders:
        raise KeyError(kind)
    return self._builders[kind](dict(config or {}))

factory.register('sms', lambda cfg: SmsNotification(int(cfg.get('max_length', 20))))</code></pre>
<ul>
  <li>The factory body mentions no channel class. It looks up a callable and invokes it.</li>
  <li>Defaults live in the builder, not in create. That is what lets an unfamiliar kind supply defaults of a shape the factory has never heard of.</li>
  <li><code>dict(config or {})</code> does two jobs: it turns None into an empty config, and it stops a builder from keeping a reference to the caller's dict.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>register</code>, <code>unregister</code>, <code>create</code>: O(1) plus whatever the builder does.</li>
  <li><code>kinds</code>: O(k) to materialise the list.</li>
  <li><code>SmsNotification.send</code>: O(m) in the message length for the truncation.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Storing classes instead of builders, which forces every channel to accept the same constructor signature.</li>
  <li>Putting the three built in kinds inside the factory constructor. Then the factory knows them and the judge cannot cleanly replace one.</li>
  <li>Caching created objects, so two calls return the same instance and a per message config silently leaks between sends.</li>
  <li>Truncating the sms to max_length and then appending the dots, which overshoots the limit by three.</li>
  <li>Reading defaults inside create, which puts channel specific knowledge back into the factory.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Discovery.</strong> Auto registration through a decorator or an entry point removes the explicit register call, and with it any guarantee about ordering.</li>
  <li><strong>Validation.</strong> Where does an unknown config key get rejected? In the builder is the only place that knows the shape.</li>
  <li><strong>Abstract Factory.</strong> When a kind needs a matched set of objects, a sender and a formatter and a retry policy, one builder returning one object stops being enough.</li>
  <li><strong>Dependency injection.</strong> A registry of builders is a container in miniature. Naming that connection shows you understand what the pattern generalises to.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'NotificationFactory',
        owns: [
          'kind to the builder that makes it'
        ],
        answers: [
          'what kinds do I know',
          'build me one of those'
        ]
      },
      {
        name: 'Notification',
        owns: [
          'nothing, it is one method'
        ],
        answers: [
          'send this to that recipient'
        ]
      },
      {
        name: 'EmailNotification',
        owns: [
          'a from address'
        ],
        answers: [
          'what an email send looks like'
        ]
      },
      {
        name: 'SmsNotification',
        owns: [
          'a sender id and a length cap'
        ],
        answers: [
          'what an sms send looks like'
        ]
      },
      {
        name: 'PushNotification',
        owns: [
          'an app id'
        ],
        answers: [
          'what a push send looks like'
        ]
      }
    ],
    edges: [
      {
        from: 'NotificationFactory',
        to: 'Notification',
        label: 'creates'
      },
      {
        from: 'Notification',
        to: 'EmailNotification',
        label: 'implemented by'
      },
      {
        from: 'Notification',
        to: 'SmsNotification',
        label: 'implemented by'
      },
      {
        from: 'Notification',
        to: 'PushNotification',
        label: 'implemented by'
      }
    ],
    flows: {
      create: [
        'NotificationFactory',
        'Notification'
      ],
      send: [
        'NotificationFactory',
        'Notification',
        'SmsNotification'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./factory-notification-channels.tests.json').then((module) => module.default as TestCase[]),
}
