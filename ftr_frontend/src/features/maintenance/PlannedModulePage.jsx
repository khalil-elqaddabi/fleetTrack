import { FileTextIcon } from "../../components/common/Icons";
import { uiClasses } from "../../components/common/uiClasses";

export default function PlannedModulePage({ title, message }) {
  return (
    <section className={`${uiClasses.card} max-w-2xl p-6`}>
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600">
          <FileTextIcon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {message}
          </p>
        </div>
      </div>
    </section>
  );
}
