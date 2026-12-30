import { IsOptional, IsString, IsUUID, Matches, MinLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must use lowercase letters, numbers, and hyphens only',
  })
  slug: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}