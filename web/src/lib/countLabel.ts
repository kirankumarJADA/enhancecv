export function countLabel(count: number, singular: string) {
  return count + ' ' + singular + (count === 1 ? '' : 's');
}
