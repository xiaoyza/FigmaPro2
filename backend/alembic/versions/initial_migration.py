"""initial migration

Revision ID: 001_initial
Revises:
Create Date: 2026-05-03

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '001_initial'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create batches table
    op.create_table(
        'batches',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('name', sa.String(500), nullable=False),
        sa.Column('status', sa.String(50), server_default='draft'),
        sa.Column('total_docs', sa.Integer(), server_default='0'),
        sa.Column('parsed', sa.Integer(), server_default='0'),
        sa.Column('parsing', sa.Integer(), server_default='0'),
        sa.Column('modules', sa.Integer(), server_default='0'),
        sa.Column('groups_count', sa.Integer(), server_default='0'),
        sa.Column('reviewing', sa.Integer(), server_default='0'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()')),
    )

    # Create batch_files table
    op.create_table(
        'batch_files',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('batch_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('batches.id', ondelete='CASCADE')),
        sa.Column('code', sa.String(20), nullable=False),
        sa.Column('name', sa.String(500), nullable=False),
        sa.Column('size', sa.String(50)),
        sa.Column('file_type', sa.String(20)),
        sa.Column('status', sa.String(50), server_default='uploading'),
        sa.Column('progress', sa.Integer(), server_default='0'),
        sa.Column('pages', sa.Integer(), server_default='0'),
        sa.Column('module_count', sa.Integer(), server_default='0'),
        sa.Column('tag_count', sa.Integer(), server_default='0'),
        sa.Column('aggregated', sa.Boolean(), server_default='false'),
        sa.Column('warn', sa.String(), nullable=True),
        sa.Column('file_path', sa.String(1000)),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()')),
    )

    # Create parsed_modules table
    op.create_table(
        'parsed_modules',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('file_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('batch_files.id', ondelete='CASCADE')),
        sa.Column('name', sa.String(500)),
        sa.Column('module_type', sa.String(100)),
        sa.Column('page_range', sa.String(50)),
        sa.Column('summary', sa.Text()),
        sa.Column('confidence', sa.Float()),
        sa.Column('ignored', sa.Boolean(), server_default='false'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()')),
    )

    # Create tags table
    op.create_table(
        'tags',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('batch_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('batches.id', ondelete='CASCADE')),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('ai_generated', sa.Boolean(), server_default='false'),
        sa.Column('is_standard', sa.Boolean(), server_default='false'),
        sa.Column('status', sa.String(50), server_default='pending'),
        sa.Column('note', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()')),
    )
    op.create_unique_constraint('uq_tag_batch_name', 'tags', ['batch_id', 'name'])

    # Create tag_stats table
    op.create_table(
        'tag_stats',
        sa.Column('tag_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('tags.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('module_count', sa.Integer(), server_default='0'),
        sa.Column('same_tag', sa.Integer(), server_default='0'),
        sa.Column('total_docs', sa.Integer(), server_default='0'),
        sa.Column('high_count', sa.Integer(), server_default='0'),
        sa.Column('avg_similarity', sa.Float(), server_default='0.0'),
    )

    # Create candidate_groups table
    op.create_table(
        'candidate_groups',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('batch_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('batches.id', ondelete='CASCADE')),
        sa.Column('name', sa.String(500)),
        sa.Column('template_title', sa.String(500)),
        sa.Column('tag', sa.String(200)),
        sa.Column('industry', sa.String(200)),
        sa.Column('high_count', sa.Integer(), server_default='0'),
        sa.Column('same_tag', sa.Integer(), server_default='0'),
        sa.Column('total_count', sa.Integer(), server_default='0'),
        sa.Column('avg_similarity', sa.Float(), server_default='0.0'),
        sa.Column('source_docs', sa.Integer(), server_default='0'),
        sa.Column('diff_summary', sa.Text()),
        sa.Column('recommend', sa.String(20)),
        sa.Column('version_suggest', sa.String(500)),
        sa.Column('stage', sa.String(50), server_default='identified'),
        sa.Column('baseline_doc', sa.String(500)),
        sa.Column('baseline_title', sa.String(500)),
        sa.Column('baseline_page', sa.String(50)),
        sa.Column('baseline_summary', sa.Text()),
        sa.Column('baseline_module_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('members', postgresql.JSONB(), server_default='[]'),
        sa.Column('commons', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'")),
        sa.Column('diffs', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'")),
        sa.Column('not_reuse', postgresql.ARRAY(sa.Text()), server_default=sa.text("'{}'")),
        sa.Column('suggestion', sa.String(20)),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()')),
    )

    # Create op_records table
    op.create_table(
        'op_records',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('group_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('candidate_groups.id', ondelete='CASCADE')),
        sa.Column('action', sa.String(100), nullable=False),
        sa.Column('time', sa.DateTime(), server_default=sa.text('now()')),
        sa.Column('user_name', sa.String(200)),
        sa.Column('detail', sa.Text()),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('tone', sa.String(50)),
    )


def downgrade() -> None:
    op.drop_table('op_records')
    op.drop_table('candidate_groups')
    op.drop_table('tag_stats')
    op.drop_table('tags')
    op.drop_table('parsed_modules')
    op.drop_table('batch_files')
    op.drop_table('batches')