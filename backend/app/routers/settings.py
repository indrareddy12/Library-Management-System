from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas, auth_utils

router = APIRouter(prefix="/api/settings", tags=["Library Settings"])

@router.get("", response_model=schemas.SettingsOut)
def get_settings(db: Session = Depends(get_db)):
    settings = db.query(models.LibrarySetting).first()
    if not settings:
        settings = models.LibrarySetting()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings

@router.put("", response_model=schemas.SettingsOut)
def update_settings(
    settings_update: schemas.SettingsUpdate,
    admin: models.User = Depends(auth_utils.require_admin),
    db: Session = Depends(get_db)
):
    settings = db.query(models.LibrarySetting).first()
    if not settings:
        settings = models.LibrarySetting()
        db.add(settings)
        db.commit()
        db.refresh(settings)

    update_data = settings_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(settings, key, value)

    db.commit()
    db.refresh(settings)
    return settings
