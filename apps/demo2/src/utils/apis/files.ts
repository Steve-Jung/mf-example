import AFAxios from '../axios';

export const onFilesUpLoad = async (files: FormData) => {
  try {
    const res = await AFAxios.post('/upload-multi-to-webp', files, {
      timeout: 60000,
    });
    return res.data;
  } catch (err) {
    console.error('onFilesUpLoad error ==>', err);
  }
};
