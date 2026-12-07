const MIN_NOTE_LENGTH = 10;

interface NoteFieldProps {
  note: string;
  onChange: (v: string) => void;
  fieldRef?: React.Ref<HTMLDivElement>;
  disabled?: boolean;
}

export default function NoteField({ note, onChange, fieldRef, disabled }: NoteFieldProps) {
  const len = note.trim().length;

  return (
    <section aria-label='준비물 및 한줄평' ref={fieldRef}>
      <div className='flex items-center justify-between mb-[10px]'>
        <strong className='text-[15px] font-bold text-[#363636]'>준비물/한줄평</strong>
        <span className='text-[13px] font-medium text-[#835CE5]'>필수항목</span>
      </div>
      <textarea
        value={note}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder='사용한 준비물과 게시물을 자유롭게 적어주세요 (10자 이상)'
        aria-label='준비물 및 한줄평'
        rows={4}
        className='w-full h-[120px] px-[16px] py-[14px] border border-[rgba(133,137,160,0.24)] focus:border-[rgba(133,137,160,0.24)] rounded-[4px] text-[14px] font-medium text-[#363636] placeholder:text-[#AAAAAA] outline-none focus:outline-none focus:ring-0 focus:shadow-none resize-none disabled:bg-[#F5F5F5]'
      />
      <span className={['block mt-[6px] text-[12px] font-medium', len >= MIN_NOTE_LENGTH ? 'text-[#AAAAAA]' : 'text-[#835CE5]'].join(' ')}>
        {len}/{MIN_NOTE_LENGTH}자 이상
      </span>
    </section>
  );
}
