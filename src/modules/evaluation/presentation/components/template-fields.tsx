import type { TemplateInput } from "./template-input.types";

const defaultInputStyle =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600";

const removeButtonStyle =
  "shrink-0 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400 disabled:hover:bg-transparent";

export interface TemplateFieldsActions {
  updateForm: <K extends keyof TemplateInput>(key: K, value: TemplateInput[K]) => void;
  updateMainTopic: (index: number, patch: Partial<TemplateInput["mainTopics"][number]>) => void;
  updateSubTopic: (
    mainTopicIndex: number,
    subTopicIndex: number,
    patch: Partial<TemplateInput["mainTopics"][number]["subTopics"][number]>
  ) => void;
  updateScoreOption: (
    scoreOptionIndex: number,
    patch: Partial<TemplateInput["scoreOptions"][number]>
  ) => void;
  addMainTopic: () => void;
  addSubTopic: (mainTopicIndex: number) => void;
  addScoreOption: () => void;
  removeScoreOption: (scoreOptionIndex: number) => void;
  removeMainTopic: (mainTopicIndex: number) => void;
  removeSubTopic: (mainTopicIndex: number, subTopicIndex: number) => void;
}

interface TemplateFieldsProps {
  form: TemplateInput;
  readOnly: boolean;
  showStatusField?: boolean;
  inputStyle?: string;
  actions: TemplateFieldsActions;
}

export function TemplateFields({
  form,
  readOnly,
  showStatusField = true,
  inputStyle = defaultInputStyle,
  actions: {
    updateForm,
    updateMainTopic,
    updateSubTopic,
    updateScoreOption,
    addMainTopic,
    addSubTopic,
    addScoreOption,
    removeScoreOption,
    removeMainTopic,
    removeSubTopic,
  },
}: TemplateFieldsProps) {
  const disabled = readOnly;

  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Template name</span>
          <input
            className={inputStyle}
            value={form.name}
            disabled={disabled}
            onChange={(event) => updateForm("name", event.target.value)}
          />
        </label>
        <label className="space-y-1 md:col-span-2">
          <span className="text-sm font-medium text-slate-700">Description</span>
          <input
            className={inputStyle}
            value={form.description}
            disabled={disabled}
            onChange={(event) => updateForm("description", event.target.value)}
          />
        </label>
        {showStatusField ? (
          <label className="space-y-1">
            <span className="text-sm font-medium text-slate-700">Status</span>
            <select
              className={inputStyle}
              value={form.status}
              disabled={disabled}
              onChange={(event) =>
                updateForm("status", event.target.value as TemplateInput["status"])
              }
            >
              <option value="draft">draft</option>
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
          </label>
        ) : null}
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Total score</span>
          <input
            className={inputStyle}
            type="number"
            value={form.totalScore}
            disabled={disabled}
            onChange={(event) => updateForm("totalScore", Number(event.target.value))}
          />
        </label>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Score scale (shared)</h3>
          <p className="text-xs text-slate-600">
            One rubric for every sub-topic. Evaluators see these same choices for each item.
          </p>
        </div>
        <div className="space-y-2">
          {form.scoreOptions.map((option, scoreOptionIndex) => (
            <div
              key={scoreOptionIndex}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-3">
                <input
                  className={inputStyle}
                  placeholder="score key"
                  value={option.key}
                  disabled={disabled}
                  onChange={(event) =>
                    updateScoreOption(scoreOptionIndex, { key: event.target.value })
                  }
                />
                <input
                  className={inputStyle}
                  placeholder="label"
                  value={option.label}
                  disabled={disabled}
                  onChange={(event) =>
                    updateScoreOption(scoreOptionIndex, { label: event.target.value })
                  }
                />
                <input
                  className={inputStyle}
                  placeholder="value"
                  type="number"
                  value={option.value}
                  disabled={disabled}
                  onChange={(event) =>
                    updateScoreOption(scoreOptionIndex, { value: Number(event.target.value) })
                  }
                />
              </div>
              {!disabled ? (
                <button
                  type="button"
                  className={removeButtonStyle}
                  disabled={form.scoreOptions.length <= 1}
                  title={
                    form.scoreOptions.length <= 1
                      ? "At least one score level is required"
                      : "Remove this score level"
                  }
                  onClick={() => removeScoreOption(scoreOptionIndex)}
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
          {!disabled ? (
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
              onClick={addScoreOption}
            >
              + Add score level
            </button>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        {form.mainTopics.map((mainTopic, mainTopicIndex) => (
          <div key={mainTopicIndex} className="space-y-3 rounded-lg border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Main Topic #{mainTopicIndex + 1}
              </h3>
              {!disabled ? (
                <button
                  type="button"
                  className={removeButtonStyle}
                  disabled={form.mainTopics.length <= 1}
                  title={
                    form.mainTopics.length <= 1
                      ? "At least one main topic is required"
                      : "Remove this main topic"
                  }
                  onClick={() => removeMainTopic(mainTopicIndex)}
                >
                  Remove main topic
                </button>
              ) : null}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <input
                className={inputStyle}
                placeholder="main topic key"
                value={mainTopic.key}
                disabled={disabled}
                onChange={(event) =>
                  updateMainTopic(mainTopicIndex, { key: event.target.value })
                }
              />
              <input
                className={inputStyle}
                placeholder="main topic title"
                value={mainTopic.title}
                disabled={disabled}
                onChange={(event) =>
                  updateMainTopic(mainTopicIndex, { title: event.target.value })
                }
              />
              <input
                className={inputStyle}
                placeholder="weight"
                type="number"
                value={mainTopic.weight}
                disabled={disabled}
                onChange={(event) =>
                  updateMainTopic(mainTopicIndex, { weight: Number(event.target.value) })
                }
              />
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">Main topic description</span>
              <input
                className={inputStyle}
                placeholder="optional"
                value={mainTopic.description}
                disabled={disabled}
                onChange={(event) =>
                  updateMainTopic(mainTopicIndex, { description: event.target.value })
                }
              />
            </label>

            <div className="space-y-3 rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-medium text-slate-600">Sub Topics</p>
              {mainTopic.subTopics.map((subTopic, subTopicIndex) => (
                <div key={subTopicIndex} className="space-y-2 rounded border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Sub-topic #{subTopicIndex + 1}
                    </span>
                    {!disabled ? (
                      <button
                        type="button"
                        className={removeButtonStyle}
                        disabled={mainTopic.subTopics.length <= 1}
                        title={
                          mainTopic.subTopics.length <= 1
                            ? "At least one sub-topic is required per main topic"
                            : "Remove this sub-topic"
                        }
                        onClick={() => removeSubTopic(mainTopicIndex, subTopicIndex)}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="grid gap-2 md:grid-cols-3">
                    <input
                      className={inputStyle}
                      placeholder="sub topic key"
                      value={subTopic.key}
                      disabled={disabled}
                      onChange={(event) =>
                        updateSubTopic(mainTopicIndex, subTopicIndex, {
                          key: event.target.value,
                        })
                      }
                    />
                    <input
                      className={inputStyle}
                      placeholder="sub topic title"
                      value={subTopic.title}
                      disabled={disabled}
                      onChange={(event) =>
                        updateSubTopic(mainTopicIndex, subTopicIndex, {
                          title: event.target.value,
                        })
                      }
                    />
                    <input
                      className={inputStyle}
                      placeholder="weight"
                      type="number"
                      value={subTopic.weight}
                      disabled={disabled}
                      onChange={(event) =>
                        updateSubTopic(mainTopicIndex, subTopicIndex, {
                          weight: Number(event.target.value),
                        })
                      }
                    />
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-slate-600">
                      Sub topic description
                    </span>
                    <input
                      className={inputStyle}
                      placeholder="optional"
                      value={subTopic.description}
                      disabled={disabled}
                      onChange={(event) =>
                        updateSubTopic(mainTopicIndex, subTopicIndex, {
                          description: event.target.value,
                        })
                      }
                    />
                  </label>
                </div>
              ))}
              {!disabled ? (
                <button
                  type="button"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                  onClick={() => addSubTopic(mainTopicIndex)}
                >
                  + Add sub topic
                </button>
              ) : null}
            </div>
          </div>
        ))}
        {!disabled ? (
          <button
            type="button"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
            onClick={addMainTopic}
          >
            + Add main topic
          </button>
        ) : null}
      </div>
    </>
  );
}
