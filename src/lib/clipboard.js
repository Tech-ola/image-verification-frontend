import { toast } from './toast'

export function copy(text) {
  const p = navigator.clipboard
    ? navigator.clipboard.writeText(text)
    : Promise.reject()
  p.then(() => toast('Copied to clipboard'))
   .catch(() => toast('Press and hold to copy'))
}