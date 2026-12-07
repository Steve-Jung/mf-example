type IcXProps = {
  fill?: string
  width?: number
  height?: number
}

const IcX = ({ fill = 'white', width = 6, height = 6 }: IcXProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 6 6" fill="none">
      <path
        d="M5.82324 0.582031L3.49219 2.91211L5.82324 5.24316L5.24121 5.8252L2.91016 3.49414L0.582031 5.82324L0 5.24121L2.32812 2.91211L0 0.584961L0.582031 0.00195312L2.91016 2.33008L5.24121 0L5.82324 0.582031Z"
        fill={fill}
      />
    </svg>
  )
}

export default IcX
