/** An icon from `design/icons`, given as the text of its file. It takes the colour of the text around it. */
export const Icon = ({ svg }: { svg: string }) => (
  <span className="icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
)
