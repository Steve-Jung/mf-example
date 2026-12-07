type RecordSectionHeaderProps = {
  title: string;
  description: string;
};

const RecordSectionHeader = ({
  title,
  description,
}: RecordSectionHeaderProps) => {
  return (
    <div className="flex flex-col gap-y-[3px] px-[20px]">
      <strong className="font-semibold text-[#363636] text-[17px] tracking-[-0.03em]">
        {title}
      </strong>
      <p className="font-medium text-[13px] text-[#AAAAAA] tracking-[-0.4px]">
        {description}
      </p>
    </div>
  );
};

export default RecordSectionHeader;
