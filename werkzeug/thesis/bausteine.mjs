// Bausteine für den Schreibteil, werden zu thesis/vendor.js gebündelt
// Editor: Tiptap/ProseMirror (MIT) · Zitierstile: citeproc-js (CPAL-1.0) · Word-Dateien packen und entpacken: fflate (MIT)
import { Editor, Node, Mark, Extension, mergeAttributes } from '@tiptap/core';
import { StarterKit } from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table';
import { Typography } from '@tiptap/extension-typography';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { Fragment, Slice } from '@tiptap/pm/model';
import CSL from 'citeproc';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';

globalThis.TCV = {
  Editor, Node, Mark, Extension, mergeAttributes, StarterKit, Placeholder, Typography,
  Table, TableRow, TableHeader, TableCell,
  Plugin, PluginKey, TextSelection, Decoration, DecorationSet, Fragment, Slice, CSL,
  zip: { zipSync, unzipSync, strToU8, strFromU8 }
};
