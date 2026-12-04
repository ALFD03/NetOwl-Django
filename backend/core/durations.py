"""Estadísticas descriptivas de duraciones con su tamaño de muestra."""

import numpy as np
import pandas as pd


def duration_stats(series: pd.Series, *, digits: int = 2) -> dict[str, float | int]:
    """Resume los valores finitos y no negativos en la unidad de la serie."""
    values = pd.to_numeric(series, errors="coerce").dropna()
    values = values[np.isfinite(values) & (values >= 0)]
    if values.empty:
        return dict.fromkeys(
            ("mean", "median", "p25", "p75", "min", "max", "std", "above_mean_rate"), 0.0
        ) | {
            "sample": 0,
        }

    mean = values.mean()
    metrics = {
        "mean": mean,
        "median": values.median(),
        "p25": values.quantile(0.25),
        "p75": values.quantile(0.75),
        "min": values.min(),
        "max": values.max(),
        "std": values.std(ddof=0),
        "above_mean_rate": values.gt(mean).mean() * 100,
    }
    return {key: round(float(value), digits) for key, value in metrics.items()} | {
        "sample": len(values)
    }
