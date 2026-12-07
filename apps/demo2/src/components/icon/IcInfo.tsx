interface IcInfoProps {
  fill?: string
  width?: number
  height?: number
}

const IcInfo = ({ fill = '#EE0005', width = 14, height = 15 }: IcInfoProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 14 15" fill="none">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7 13.8333C10.2217 13.8333 12.8333 11.2217 12.8333 8C12.8333 4.77834 10.2217 2.16667 7 2.16667C3.77834 2.16667 1.16667 4.77834 1.16667 8C1.16667 11.2217 3.77834 13.8333 7 13.8333ZM7 15C10.866 15 14 11.866 14 8C14 4.13401 10.866 1 7 1C3.13401 1 0 4.13401 0 8C0 11.866 3.13401 15 7 15Z"
        fill={fill}
      />
      <path
        d="M7.81641 12.0837H6.18262V6.83374H7.81641V12.0837ZM6.99902 3.91675C7.57886 3.91675 8.04872 4.38674 8.04883 4.96655C8.04883 5.54645 7.57892 6.01636 6.99902 6.01636C6.41921 6.01625 5.94922 5.54639 5.94922 4.96655C5.94932 4.38681 6.41928 3.91685 6.99902 3.91675Z"
        fill={fill}
      />
    </svg>
  )
}

export default IcInfo
