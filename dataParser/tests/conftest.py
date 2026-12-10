from unittest.mock import MagicMock

import pytest


@pytest.fixture(autouse=True)
def stub_heavy_services(monkeypatch):
    """NdBuilderService builds these in __init__: one reads game tables from
    data/vendor, the other reads and writes the image cache next to the source."""
    monkeypatch.setattr("services.nd_builder_service.ValueConverterService", MagicMock())
    monkeypatch.setattr("services.nd_builder_service.ImageProvider", MagicMock())
