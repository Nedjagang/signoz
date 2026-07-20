import { useMemo } from 'react';

import type { VariableFormModel } from '../../../DashboardSettings/Variables/variableFormModel';
import type {
	VariableSelection,
	VariableSelectionMap,
} from '../../selectionTypes';
import {
	reconcileWithOptions,
	resolveDefaultSelection,
} from '../../utils/resolveVariableSelection';
import { useAutoSelect } from '../../hooks/useAutoSelect';
import ValueSelector from './ValueSelector';
import { useVariableOptions } from '../../hooks/useVariableOptions';

interface VariableValueControlProps {
	variable: VariableFormModel;
	/** All variables (Dynamic scopes its options by sibling selections). */
	variables: VariableFormModel[];
	/** All current selections (fed to the Query request payload). */
	selections: VariableSelectionMap;
	selection: VariableSelection;
	onChange: (selection: VariableSelection) => void;
	/** Batched auto-selection fill applied when options resolve. */
	onAutoSelect: (selection: VariableSelection) => void;
}

/**
 * The single value picker for QUERY / CUSTOM / DYNAMIC variables. Options + fetch
 * state come from {@link useVariableOptions}; this component only reconciles the
 * selection against the options and renders — the view is decoupled from how the
 * options are sourced (Container/Presentational).
 */
function VariableValueControl({
	variable,
	variables,
	selections,
	selection,
	onChange,
	onAutoSelect,
}: VariableValueControlProps): JSX.Element {
	const { options, loading, errorMessage, onRetry } = useVariableOptions(
		variable,
		variables,
		selections,
	);

	useAutoSelect(variable, options, selection, onAutoSelect);

	// The selection to fall back to when the multi-select closes empty: the
	// configured default reconciled against the current options (ALL, the
	// configured default, or the first option) — the same resolver the seed and
	// auto-select use, so an empty pick lands exactly where the first load would.
	const emptyFallback = useMemo<VariableSelection>(() => {
		const seed = resolveDefaultSelection(variable);
		return reconcileWithOptions(variable, seed, options) ?? seed;
	}, [variable, options]);

	return (
		<ValueSelector
			options={options}
			multiSelect={variable.multiSelect}
			showAllOption={variable.showAllOption}
			loading={loading}
			errorMessage={errorMessage}
			onRetry={onRetry}
			selection={selection}
			onChange={onChange}
			emptyFallback={emptyFallback}
			testId={`variable-select-${variable.name}`}
		/>
	);
}

export default VariableValueControl;
