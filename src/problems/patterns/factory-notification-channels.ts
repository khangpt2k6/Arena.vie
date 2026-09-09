import type { Problem, TestCase } from '../types'
import referencePython from './factory-notification-channels.reference.py?raw'
import runnerPython from './factory-notification-channels.runner.py?raw'
import starterPython from './factory-notification-channels.starter.py?raw'

const description = `
<p>A service sends notifications over several channels, and the set of channels keeps growing. Creation lives in one factory that grows by registration, so a new channel is added without editing the factory.</p>

<h3>The three channels</h3>
<p>Every channel exposes <code>send(recipient: str, message: str) -> str</code>, which returns one formatted string and prints nothing.</p>
<ul>
  <li><code>EmailNotification(sender='no-reply')</code> sends <code>'email no-reply -&gt; bob: hi'</code>.</li>
  <li><code>SmsNotification(max_length=20)</code> sends <code>'sms -&gt; bob: hi'</code>. When the message is longer than <code>max_length</code>, cut it to <code>max_length - 3</code> characters and append three dots.</li>
  <li><code>PushNotification(priority='normal')</code> sends <code>'push[normal] -&gt; bob: hi'</code>.</li>
</ul>

<h3>NotificationFactory</h3>
<pre><code>NotificationFactory()
def register(self, kind: str, builder) -> None
def unregister(self, kind: str) -> None
def kinds(self) -> list[str]
def create(self, kind: str, config: dict = None)
def send(self, kind: str, recipient: str, message: str, config: dict = None) -> str</code></pre>
<ul>
  <li><code>register(kind, builder)</code> registers a callable that takes exactly one argument, a config dict, and returns a notification object. Registering a kind that already exists replaces its builder.</li>
  <li><code>unregister(kind)</code> removes a kind, and does nothing for one that is not there. It does not raise and does not return a bool.</li>
  <li><code>kinds()</code> returns the kind names in registration order.</li>
  <li><code>create(kind, config)</code> returns a fresh notification object, never a class and never a string. Two calls never return the same object. <code>config</code> may be omitted or <code>None</code>, and both mean <code>{}</code>. An unregistered kind raises <code>KeyError</code>.</li>
  <li><code>send(kind, recipient, message, config)</code> creates one object and sends through it, so an unregistered kind raises <code>KeyError</code> here too.</li>
</ul>

<h3>default_factory</h3>
<p><code>default_factory()</code> takes no arguments and returns a factory with three kinds already registered, in the order <code>'email'</code>, <code>'sms'</code>, <code>'push'</code>. A config passed in overrides the corresponding class default.</p>

<h3>Extensibility requirement</h3>
<p>The judge registers a kind it wrote itself, and in one case registers over the built in <code>'email'</code> kind. The factory has to handle both without knowing what that class is.</p>

<h3>Output format</h3>
<pre><code>email -> f'email {sender} -&gt; {recipient}: {message}'
sms   -> f'sms -&gt; {recipient}: {message}'
push  -> f'push[{priority}] -&gt; {recipient}: {message}'</code></pre>

<h3>Constraints</h3>
<p><code>kind</code> is always a <code>str</code> such as <code>'email'</code>. <code>config</code> is always a <code>dict</code> whose keys are constructor argument names.</p>
`

export const factoryNotificationChannels: Problem = {
  slug: 'factory-notification-channels',
  title: 'Factory: Notification Channels',
  difficulty: 'Medium',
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
    'Store builders, not classes. That way a kind with unusual construction arguments stays self contained inside its own builder.',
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

<h3>Follow ups the interviewer will reach for</h3>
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
