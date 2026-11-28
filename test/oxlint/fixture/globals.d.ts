declare namespace JSX {
  type Element = object
  interface IntrinsicElements {
    button: object
    img: object
  }
  interface ElementChildrenAttribute {
    children: object
  }
}

declare function UCard(props: { children?: object }): JSX.Element
declare module 'react' {
  export function useEffect(effect: () => void, deps?: Array<unknown>): void
}
declare const page: {
  getByRole: (role: string, options: { name: string }) => { click: () => Promise<void> }
}
declare function test(name: string, body: () => Promise<void>): void
