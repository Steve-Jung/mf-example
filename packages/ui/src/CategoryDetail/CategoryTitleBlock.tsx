interface CategoryTitleBlockProps {
  title: string;
  ordoName: string;
  familiaName: string;
  nameAlias: string;
}

export function CategoryTitleBlock({
  title,
  ordoName,
  familiaName,
  nameAlias,
}: CategoryTitleBlockProps) {
  const taxonomy = [ordoName, familiaName].filter(Boolean).join(' ∙ ');

  return (
    <div className="flex flex-col gap-[12px] px-[20px]">
      <div className="flex flex-col gap-[6px]">
        <h2 className="text-[21px] font-semibold leading-[25px] text-black">
          {title}
        </h2>
        {taxonomy && (
          <p className="text-[14px] font-normal leading-[17px] text-[#767676]">
            {taxonomy}
          </p>
        )}
      </div>
      {nameAlias && (
        <p className="text-[15px] font-normal leading-[18px] text-[#767676]">
          {nameAlias}
        </p>
      )}
    </div>
  );
}
