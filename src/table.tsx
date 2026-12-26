import {forwardRef, type ComponentPropsWithoutRef} from 'react';
import {classes} from './classes.js';
export interface TableProps extends ComponentPropsWithoutRef<'table'> { label: string; }
const Root=forwardRef<HTMLTableElement,TableProps>(function Table({label,className,...props},ref){
  return <div className="rw-static-table-frame" role="region" aria-label={label} tabIndex={0}>
    <table {...props} ref={ref} className={classes('rw-static-table',className)} />
  </div>;
});
function HeaderCell({scope='col',...props}:ComponentPropsWithoutRef<'th'>){return <th {...props} scope={scope}/>;}
export const Table=Object.assign(Root,{
  Caption:(props:ComponentPropsWithoutRef<'caption'>)=><caption {...props}/>,
  Head:(props:ComponentPropsWithoutRef<'thead'>)=><thead {...props}/>,
  Body:(props:ComponentPropsWithoutRef<'tbody'>)=><tbody {...props}/>,
  Foot:(props:ComponentPropsWithoutRef<'tfoot'>)=><tfoot {...props}/>,
  Row:(props:ComponentPropsWithoutRef<'tr'>)=><tr {...props}/>,
  HeaderCell,
  Cell:(props:ComponentPropsWithoutRef<'td'>)=><td {...props}/>,
});
