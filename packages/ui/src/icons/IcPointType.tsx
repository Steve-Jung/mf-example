interface IcPointTypeProps {
  type: string | null;
  size?: number;
}

export function getPointTypeIconBg(type: string | null): string {
  const lower = (type ?? '').toLowerCase();
  if (
    lower.includes('river') ||
    lower.includes('강') ||
    lower.includes('dam') ||
    lower.includes('댐') ||
    lower.includes('reservoir') ||
    lower.includes('저수지') ||
    lower.includes('bridge') ||
    lower.includes('다리') ||
    lower.includes('교각') ||
    lower.includes('fresh') ||
    lower.includes('민물') ||
    lower.includes('담수')
  )
    return '#F7FBF3';
  return '#F3F6FB';
}

export function IcPointType({ type, size = 44 }: IcPointTypeProps) {
  const lower = (type ?? '').toLowerCase();

  if (
    lower.includes('sea') ||
    lower.includes('바다') ||
    lower.includes('해수')
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M7.02148 19.25C10.6882 19.25 12.6233 16.1944 13.1326 14.6666C13.6419 16.1944 15.577 19.25 19.2437 19.25C22.9104 19.25 24.8456 16.1944 25.3548 14.6666C25.8641 16.1944 27.7993 19.25 31.4659 19.25M13.4437 28.105C18.6375 28.105 19.0455 25.0494 19.5548 23.5216C20.064 25.0494 21.9992 28.105 25.6659 28.105C29.3326 28.105 31.2677 25.0494 31.777 23.5216C32.2863 25.0494 34.2214 28.105 37.8881 28.105"
          stroke="#0041FF"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (lower.includes('place') || lower.includes('장소')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 22C0 9.84974 9.84974 0 22 0C34.1503 0 44 9.84974 44 22C44 34.1503 34.1503 44 22 44C9.84974 44 0 34.1503 0 22Z"
          fill="#F3F6FB"
        />
        <path
          d="M13.9037 27.0416C14.6631 27.0416 15.2787 26.426 15.2787 25.6666C15.2787 24.9072 14.6631 24.2916 13.9037 24.2916V25.6666V27.0416ZM30.0981 24.2916C29.3387 24.2916 28.7231 24.9072 28.7231 25.6666C28.7231 26.426 29.3387 27.0416 30.0981 27.0416V25.6666V24.2916ZM15.4314 18.4868C14.672 18.4868 14.0564 19.1024 14.0564 19.8618C14.0564 20.6212 14.672 21.2368 15.4314 21.2368V19.8618V18.4868ZM28.5764 21.2368C29.3358 21.2368 29.9514 20.6212 29.9514 19.8618C29.9514 19.1024 29.3358 18.4868 28.5764 18.4868V19.8618V21.2368ZM11.0791 25.6666V24.2916C10.6893 24.2916 10.3178 24.4571 10.057 24.7469C9.79626 25.0367 9.67077 25.4236 9.71177 25.8112L11.0791 25.6666ZM32.9227 25.6666L34.2901 25.8112C34.3311 25.4236 34.2056 25.0367 33.9448 24.7469C33.684 24.4571 33.3125 24.2916 32.9227 24.2916V25.6666ZM22.0009 16.1951H20.6259V35.1396H22.0009H23.3759V16.1951H22.0009ZM15.4314 19.8618V21.2368H28.5764V19.8618V18.4868H15.4314V19.8618ZM25.6676 12.5285H24.2926C24.2926 13.7941 23.2666 14.8201 22.0009 14.8201V16.1951V17.5702C24.7853 17.5702 27.0426 15.3129 27.0426 12.5285H25.6676ZM22.0009 16.1951V14.8201C20.7353 14.8201 19.7092 13.7941 19.7092 12.5285H18.3342H16.9592C16.9592 15.3129 19.2165 17.5702 22.0009 17.5702V16.1951ZM18.3342 12.5285H19.7092C19.7092 11.2628 20.7353 10.2368 22.0009 10.2368V8.86182V7.48682C19.2165 7.48682 16.9592 9.74405 16.9592 12.5285H18.3342ZM22.0009 8.86182V10.2368C23.2666 10.2368 24.2926 11.2628 24.2926 12.5285H25.6676H27.0426C27.0426 9.74405 24.7853 7.48682 22.0009 7.48682V8.86182ZM22.0009 35.1396V33.7646C20.4904 33.7646 18.2315 33.3294 16.2951 32.0737C14.4122 30.8527 12.7974 28.8402 12.4465 25.522L11.0791 25.6666L9.71177 25.8112C10.1573 30.0244 12.2811 32.7483 14.7989 34.381C17.2631 35.979 20.0668 36.5146 22.0009 36.5146V35.1396ZM22.0009 35.1396V36.5146C23.935 36.5146 26.7387 35.979 29.203 34.381C31.7207 32.7483 33.8445 30.0244 34.2901 25.8112L32.9227 25.6666L31.5553 25.522C31.2044 28.8402 29.5896 30.8527 27.7067 32.0737C25.7704 33.3294 23.5114 33.7646 22.0009 33.7646V35.1396ZM32.9227 25.6666V24.2916H30.0981V25.6666V27.0416H32.9227V25.6666ZM11.0791 25.6666H13.9037V24.2916H11.0791V25.6666Z"
          fill="#002FB9"
        />
      </svg>
    );
  }

  if (
    lower.includes('fresh') ||
    lower.includes('민물') ||
    lower.includes('담수')
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M16.626 26.9801C17.1517 29.4758 18.7558 31.0508 21.4385 31.7051M31.625 26.7361C31.625 32.0518 27.3157 36.3611 22 36.3611C16.6843 36.3611 12.375 32.0518 12.375 26.7361C12.375 21.4204 22 8.55554 22 8.55554C22 8.55554 31.625 21.4204 31.625 26.7361Z"
          stroke="#28B915"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (lower.includes('dam') || lower.includes('댐')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M17.8182 15.3593V12.375H26.0455V15.3593M17.8182 15.3593L15.125 31.625H9.625V15.3593H17.8182ZM26.0455 15.3593L28.875 31.625H34.375V15.3593H26.0455ZM19.6515 31.625H24.2121"
          stroke="#179107"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (
    lower.includes('bridge') ||
    lower.includes('다리') ||
    lower.includes('교각')
  ) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5.5 26.5833H38.5M5.5 21.0833C6.41667 19.25 10.0833 11.9166 22 11.9166M22 11.9166C33.9167 11.9166 37.5833 19.25 38.5 21.0833M22 11.9166V26.5833M12.8333 14.0172V32.0833M31.1667 14.0172V32.0833"
          stroke="#179107"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (lower.includes('reservoir') || lower.includes('저수지')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M8.25 21.0833L15.5833 11L22 21.0833L29.3333 14.6667L35.75 21.0833"
          stroke="#179107"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.25 25.6666C16.2709 25.6666 27.7291 25.6666 35.75 25.6666"
          stroke="#179107"
          strokeWidth="2.40625"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11.917 30.25C17.799 30.25 26.2017 30.25 32.0837 30.25"
          stroke="#179107"
          strokeWidth="2.40625"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17.417 34.8334C20.0906 34.8334 23.91 34.8334 26.5837 34.8334"
          stroke="#179107"
          strokeWidth="2.40625"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (lower.includes('river') || lower.includes('강')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M7.33301 32.0834L18.3788 24.7917L9.78061 19.3578L19.6112 11.9167H24.4721L18.4534 17.6148L36.6663 25.6667L31.8746 32.0834M23.8732 24.46L28.4163 27.5L24.4721 32.0834M21.083 28.4167L16.4997 32.0834"
          stroke="#179107"
          strokeWidth="2.6298"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="22" cy="22" r="9" stroke="#9CA3AF" strokeWidth="2.75" />
      <path
        d="M22 13C22 13 13 21 13 27C13 31.4183 17.0294 35 22 35C26.9706 35 31 31.4183 31 27C31 21 22 13 22 13Z"
        stroke="#9CA3AF"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
