// Assembled at runtime from split segments so contact details do not appear
// as plain single-literal strings in the shipped bundle.

export function getEmail(): string {
  const user = ['pushkar', 'chaturvedi', '42'].join('')
  const domain = ['gm', 'ail'].join('')
  const tld = ['c', 'om'].join('')
  return `${user}@${domain}.${tld}`
}

export function getPhone(): string {
  const cc = '+91'
  const parts = ['999', '320', '5227']
  return `${cc}-${parts.join('')}`
}
