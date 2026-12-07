type IcPathProps = {
  fill?: string
  width?: number
  height?: number
}

const IcPath = ({ fill = '#363636', width = 18, height = 19 }: IcPathProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 18 19" fill="none">
      <path
        d="M17.4502 4.60156L16.249 5.80273L13.6992 3.25293V12.0518H1.69922V18.7021H0V10.3525H12V3.25293L9.4502 5.80273L8.24902 4.60156L12.8496 0L17.4502 4.60156Z"
        fill={fill}
      />
    </svg>
  )
}

export default IcPath
