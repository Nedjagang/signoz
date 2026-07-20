import { useMemo, useState } from 'react';
import { CustomMultiSelect, CustomSelect } from 'components/NewSelect';
import type { OptionData } from 'components/NewSelect/types';

import type { VariableSelection } from '../../selectionTypes';
import styles from '../../VariablesBar.module.scss';

interface ValueSelectorProps {
	options: string[];
	multiSelect: boolean;
	showAllOption: boolean;
	loading?: boolean;
	selection: VariableSelection;
	onChange: (selection: VariableSelection) => void;
	/**
	 * Selection to commit when the multi-select closes with nothing selected —
	 * the variable's default (resolved against the current options), so an empty
	 * pick falls back to the default exactly like the first load.
	 */
	emptyFallback: VariableSelection;
	testId?: string;
	/** Option-fetch error surfaced in the dropdown, with a retry action. */
	errorMessage?: string | null;
	onRetry?: () => void;
}

/**
 * Single/multi value picker for Custom/Query/Dynamic variables. Reuses the shared
 * NewSelect components (search + "ALL"). Multi-select edits are buffered locally
 * while the dropdown is open and committed once on close, so toggles don't cascade
 * to dependent variables/panels per click; closing with an empty selection commits
 * {@link ValueSelectorProps.emptyFallback} instead.
 */
function ValueSelector({
	options,
	multiSelect,
	showAllOption,
	loading,
	selection,
	onChange,
	emptyFallback,
	testId,
	errorMessage,
	onRetry,
}: ValueSelectorProps): JSX.Element {
	const optionData = useMemo<OptionData[]>(
		() => options.map((option) => ({ label: option, value: option })),
		[options],
	);

	// All-selected → the full option set so CustomMultiSelect engages its "all"
	// path (overlay when closed, every option checked when open). The scalar
	// sentinel would instead render a literal `__ALL__` row.
	const committedValues = useMemo<string[]>(
		() =>
			selection.allSelected
				? options
				: (Array.isArray(selection.value) ? selection.value : []).map(String),
		[selection, options],
	);

	// Buffer edits while the dropdown is open; the committed selection is shown
	// when closed. This defers the dependent cascade to a single commit-on-close.
	const [isOpen, setIsOpen] = useState(false);
	const [draft, setDraft] = useState<string[]>(committedValues);

	const commit = (values: string[]): void => {
		if (values.length === 0) {
			onChange(emptyFallback);
			return;
		}
		// CustomMultiSelect emits the full value set when ALL is picked.
		const isAll =
			showAllOption &&
			options.length > 0 &&
			options.every((option) => values.includes(option));
		onChange({ value: values, allSelected: isAll });
	};

	if (multiSelect) {
		return (
			<CustomMultiSelect
				className={styles.control}
				data-testid={testId}
				options={optionData}
				value={isOpen ? draft : committedValues}
				loading={loading}
				errorMessage={errorMessage}
				onRetry={onRetry}
				showSearch
				placeholder="Select value"
				// Show one truncated tag + a bare "+N" for the rest so the chips never
				// crowd out the caret in the fixed-width control (ALL shows "ALL").
				maxTagCount={1}
				maxTagTextLength={10}
				maxTagPlaceholder={(omitted): string => `+${omitted.length}`}
				// Offer ALL only once options load, else a concrete value reads as "all".
				enableAllSelection={showAllOption && options.length > 0}
				onDropdownVisibleChange={(open): void => {
					if (open) {
						setDraft(committedValues);
						setIsOpen(true);
						return;
					}
					setIsOpen(false);
					commit(draft);
				}}
				onChange={(next): void => {
					const values = Array.isArray(next)
						? next.map(String)
						: next
							? [String(next)]
							: [];
					setDraft(values);
				}}
				onClear={(): void => {
					setDraft([]);
					// A clear on the closed control falls back to the default immediately;
					// while open it just empties the draft (committed on close).
					if (!isOpen) {
						onChange(emptyFallback);
					}
				}}
			/>
		);
	}

	return (
		<CustomSelect
			className={styles.control}
			data-testid={testId}
			options={optionData}
			value={
				selection.value == null || Array.isArray(selection.value)
					? undefined
					: String(selection.value)
			}
			loading={loading}
			errorMessage={errorMessage}
			onRetry={onRetry}
			showSearch
			placeholder="Select value"
			onChange={(next): void =>
				onChange({ value: next == null ? '' : String(next), allSelected: false })
			}
		/>
	);
}

export default ValueSelector;
