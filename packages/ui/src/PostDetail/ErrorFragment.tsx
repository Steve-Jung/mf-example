import commonBgEmptyPng from '../assets/common/bg-empty.png';

interface ErrorFragmentProps {
  title: string;
  description?: string;
}

const ErrorFragment = ({ title, description }: ErrorFragmentProps) => {
  return (
    <div className="flex flex-1 w-full flex-col items-center justify-center">
      <div className="w-full px-[23px] text-center">
        <h3 className="font-semibold text-[17px] text-[#666]">{title}</h3>
        {description && (
          <p className="mt-[10px] font-medium text-[14px] text-[#aaa]">
            {description}
          </p>
        )}
      </div>
      <div className="relative w-full h-[300px] mt-[80px]">
        <img
          alt="empty"
          src={commonBgEmptyPng}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    </div>
  );
};

export default ErrorFragment;
