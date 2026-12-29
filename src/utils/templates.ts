import {zipEntries} from '../attachments.ts'
import {columns} from './importRows.ts'
import type {Kind} from '../../shared/domain.ts'

const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const pkg='http://schemas.openxmlformats.org/package/2006/relationships'
const content='application/vnd.openxmlformats-officedocument.spreadsheetml.'
export const essentialKeys={driver:['dni','first_name','last_name'],vehicle:['plate','type']}
export function template(kind:Kind,complete=false){
  const fields=columns(kind)
  const keys=!complete?essentialKeys[kind]:kind==='driver'?['dni','first_name','last_name','cuil','phone','email','birth_date','hired_on','address','emergency','notes']:Object.keys(fields)
  const name=kind==='driver'?'Choferes':'Flota'
  const cols=keys.map((key,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.max(19,fields[key].length+6)+'" customWidth="1" style="1"/>').join('')
  const header=keys.map((key,i)=>'<c r="'+String.fromCharCode(65+i)+'1" s="2" t="inlineStr"><is><t>'+fields[key]+'</t></is></c>').join('')
  const parts:Record<string,string>={
    '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${content}sheet.main+xml"/>
      <Override PartName="/xl/styles.xml" ContentType="${content}styles+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${content}worksheet+xml"/></Types>`,
    '_rels/.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="${name}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${pkg}">
      <Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/>
      <Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml':`<styleSheet xmlns="${ns}">
      <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
      <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF375831"/><bgColor indexed="64"/></patternFill></fill></fills>
      <borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
      <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment vertical="center" indent="1" horizontal="left"/></xf></cellXfs>
      <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
      <cols>${cols}</cols><sheetData><row r="1" ht="26" customHeight="1">${header}</row></sheetData>
      ${kind==='vehicle'?'<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="B2:B2501"><formula1>"Chasis,Tractor,Semirremolque,Acoplado,Otro"</formula1></dataValidation></dataValidations>':''}</worksheet>`
  }
  return zipEntries(Object.entries(parts).map(([path,xml])=>({name:path,file:new Blob(['<?xml version="1.0" encoding="UTF-8"?>',xml])})))
}
