import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        assert response.json() == {"status": "ok"}


@pytest.mark.asyncio
async def test_root():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/")
        assert response.status_code == 200
        assert "version" in response.json()


@pytest.mark.asyncio
async def test_get_batch_not_found():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/batches/00000000-0000-0000-0000-000000000000")
        assert response.status_code == 404


@pytest.mark.asyncio
async def test_reject_group_requires_reason():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/candidate-groups/00000000-0000-0000-0000-000000000001/reject",
            json={}
        )
        assert response.status_code == 400
        assert "reason is required" in response.json()["detail"]


@pytest.mark.asyncio
async def test_return_retag_requires_reason():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post(
            "/api/candidate-groups/00000000-0000-0000-0000-000000000001/return-retag",
            json={}
        )
        assert response.status_code == 400
        assert "reason is required" in response.json()["detail"]


@pytest.mark.asyncio
async def test_merge_tags_requires_body():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/tags/merge", json={})
        assert response.status_code == 400


@pytest.mark.asyncio
async def test_rename_tag_requires_body():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.patch("/api/tags/test-tag", json={})
        assert response.status_code == 400
        assert "name is required" in response.json()["detail"]
