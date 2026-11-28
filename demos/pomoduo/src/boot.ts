// Runs after the frame's guards and before the app. Each screen is a member the page names in its
// address, so a screen that reloads (to turn the music on) comes back as the same member.
import { frame } from '@emju/demo-kit/frame'

// oxlint-disable-next-line import/no-unassigned-import -- configures zod before the app loads it
import './jitless.ts'

const member = frame.params.get('member')
const name = frame.params.get('name')
if (member) localStorage.setItem('pomoduo:member', JSON.stringify(member))
if (name) localStorage.setItem('pomoduo:settings', JSON.stringify({ name }))
