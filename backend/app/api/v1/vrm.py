from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies import get_current_admin
from app.models.vrm_asset import VrmAsset
from app.schemas.common import VrmAssetCreate, VrmAssetResponse

router = APIRouter()


@router.get("/assets", response_model=list[VrmAssetResponse])
async def list_assets(db: AsyncSession = Depends(get_db)) -> list[VrmAssetResponse]:
    result = await db.execute(select(VrmAsset).order_by(VrmAsset.created_at.asc()))
    assets = result.scalars().all()
    return [VrmAssetResponse.model_validate(asset) for asset in assets]


@router.get("/assets/{asset_id}", response_model=VrmAssetResponse)
async def get_asset(asset_id: str, db: AsyncSession = Depends(get_db)) -> VrmAssetResponse:
    result = await db.execute(select(VrmAsset).where(VrmAsset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="VRM asset not found")
    return VrmAssetResponse.model_validate(asset)


@router.get("/expression-map")
async def get_expression_map() -> dict:
    return {
        "neutral": {"expression": "neutral", "animation": "idle"},
        "thinking": {"expression": "surprised", "animation": "thinking"},
        "warm": {"expression": "happy", "animation": "gentle"},
        "supportive": {"expression": "relaxed", "animation": "nod"},
    }


@router.post("/assets", response_model=VrmAssetResponse, status_code=status.HTTP_201_CREATED)
async def create_asset(
    payload: VrmAssetCreate,
    _: object = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> VrmAssetResponse:
    if payload.is_default:
        current_default = await db.execute(select(VrmAsset).where(VrmAsset.is_default.is_(True)))
        for asset in current_default.scalars().all():
            asset.is_default = False

    asset = VrmAsset(**payload.model_dump())
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    return VrmAssetResponse.model_validate(asset)
