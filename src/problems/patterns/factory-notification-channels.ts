import type { Problem, TestCase } from '../types'
import cases from './factory-notification-channels.tests.json'
import referencePython from './factory-notification-channels.reference.py?raw'
import runnerPython from './factory-notification-channels.runner.py?raw'
import starterPython from './factory-notification-channels.starter.py?raw'

const description = `
<p>A service sends notifications over several channels, and the number of channels keeps growing. This problem drills the Factory pattern: object creation lives in one place and grows by registration, not by editing old code.</p>

<h3>Three channels</h3>
<ul>
  <li><code>EmailNotification(sender)</code> where <code>sender</code> defaults to <code>no-reply</code>. Returns <code>email SENDER -&gt; RECIPIENT: MESSAGE</code>.</li>
  <li><code>SmsNotification(max_length)</code> defaulting to 20. When the message is longer than the limit, cut it to <code>max_length - 3</code> characters and append three dots. Returns <code>sms -&gt; RECIPIENT: MESSAGE</code>.</li>
  <li><code>PushNotification(priority)</code> defaulting to <code>normal</code>. Returns <code>push[PRIORITY] -&gt; RECIPIENT: MESSAGE</code>.</li>
</ul>

<h3>The NotificationFactory class</h3>
<ul>
  <li><code>register(kind, builder)</code> binds a kind to a builder. The builder takes exactly one argument, a config dict, and returns a notification object.</li>
  <li><code>unregister(kind)</code> drops a kind. Dropping a missing kind does nothing.</li>
  <li><code>kinds()</code> returns the kinds in registration order.</li>
  <li><code>create(kind, config)</code> calls the matching builder and returns a fresh object. Two calls must never return the same object. An unregistered kind raises <code>KeyError</code>.</li>
  <li><code>send(kind, recipient, message, config)</code> creates then sends, returning the result string.</li>
</ul>

<h3>The default_factory function</h3>
<p>Returns a factory with three kinds already registered, in the order <code>email</code>, <code>sms</code>, <code>push</code>. Any config passed in must override the corresponding class default.</p>

<h3>The deciding requirement</h3>
<p>The judge registers a kind it wrote itself, and in one case it registers over the built in <code>email</code> kind. The factory has to handle both without knowing what that class is.</p>
`

export const factoryNotificationChannels: Problem = {
  slug: 'factory-notification-channels',
  title: 'Factory: Notification Channels',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Factory', 'Registry', 'Configuration'],
  oopFocus: [
    'Centralize object creation',
    'Extend by registration rather than by editing',
    'Keep configuration out of the consuming class',
  ],
  summary:
    'Build a factory with a registry of notification channels. Adding a channel must not touch the factory.',
  description,
  levels: [
    {
      level: 1,
      title: 'Three channels and a default factory',
      goal: 'Build objects from a kind and a config',
      description:
        'Implement the three sender classes and default_factory. Pay attention to the sms truncation rule and to config overriding class defaults.',
    },
    {
      level: 2,
      title: 'A complete registry',
      goal: 'Drop kinds, report errors, build fresh objects',
      description:
        'An unregistered kind raises KeyError. Two create calls for the same kind must produce two distinct objects, never a shared instance.',
    },
    {
      level: 3,
      title: 'A foreign channel',
      goal: 'Register alongside and register over',
      description:
        'The judge registers a class of its own, and in one case registers over the built in email kind. The factory should take both without complaint.',
    },
  ],
  hints: [
    'Store builders, not classes. That way a kind with unusual construction arguments stays self contained inside its own builder.',
    'Copy the config dict inside create before passing it along, so the caller cannot mutate your internal state.',
    'Do not cache created objects. The spec requires a fresh object from every create call.',
    'The sms rule is cut to max_length minus 3 then append three dots, and only when the message is longer than max_length.',
  ],
  editorial: `
<p>A factory earns its place when the decision of what to build is repeated in several places, or when the list of kinds grows over time.</p>
<h3>Why store builders instead of classes</h3>
<p>If the registry only stores classes, the factory has to know what arguments each class takes. Storing a callable that accepts a config dict lets each kind read its own configuration, and the factory needs to know nothing more.</p>
<h3>Why a fresh object each time</h3>
<p>These sender objects carry their own configuration. Share a single instance and one call configuration leaks into the next. That is a very hard class of bug to trace in a real system.</p>
<h3>Common traps</h3>
<ul>
  <li>Writing an if chain over the kind name right inside create. It runs, but it defeats the purpose of the exercise.</li>
  <li>Using the caller config dict directly, leaving your internals open to outside mutation.</li>
  <li>Forgetting that registering over an existing kind must fully replace its behaviour.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
