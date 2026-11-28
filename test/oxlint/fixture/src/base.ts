declare const value: string | undefined

export function load(input: unknown) {
  const length = value!.length
  const items = [1, 2, 3]
  if (input == null) console.log(items.filter((n) => n > 1).map((n) => n * 2))
  Promise.resolve(1)
  return Reflect.get({ a: length }, 'a')
}
