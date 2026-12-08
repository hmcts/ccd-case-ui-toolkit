import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { RpxTranslationModule } from 'rpx-xui-translation';
import { LabelSubstitutorModule } from '../../directives/substitutor';
import { PaletteModule } from '../palette';
import { CaseHeaderComponent } from './case-header.component';

@NgModule({
    imports: [
        CommonModule,
        RouterModule,
        PaletteModule,
        LabelSubstitutorModule,
        RpxTranslationModule.forChild()
    ],
    declarations: [
        CaseHeaderComponent,
    ],
    exports: [
        CaseHeaderComponent,
    ]
})
export class CaseHeaderModule {}
